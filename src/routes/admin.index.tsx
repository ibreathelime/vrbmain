import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { checkIsAdmin, claimFirstAdmin, adminStats } from "@/lib/admin.functions";
import {
  Users,
  Store,
  Package,
  ShoppingBag,
  Banknote,
  AlertCircle,
  Shield,
  ArrowRight,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Spinner } from "@/components/Spinner";

export const Route = createFileRoute("/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const fetchAdmin = useServerFn(checkIsAdmin);
  const fetchStats = useServerFn(adminStats);
  const claim = useServerFn(claimFirstAdmin);
  const qc = useQueryClient();

  const adminQ = useQuery({ queryKey: ["is-admin"], queryFn: () => fetchAdmin() });
  const statsQ = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => fetchStats(),
    enabled: adminQ.data?.isAdmin === true,
  });

  const claimMut = useMutation({
    mutationFn: () => claim(),
    onSuccess: async () => {
      toast.success("You are now the super admin");
      await qc.invalidateQueries({ queryKey: ["is-admin"] });
      await qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (adminQ.isLoading)
    return (
      <p className="text-sm text-muted-foreground">
        <Spinner /> Loading…
      </p>
    );

  // First-time bootstrap
  if (!adminQ.data?.isAdmin && !adminQ.data?.hasAnyAdmin) {
    return (
      <div className="rounded-2xl border border-dashed border-primary/50 bg-primary/5 p-8 text-center">
        <Shield className="mx-auto mb-3 size-8 text-primary" />
        <h2 className="text-lg font-bold">Set up Super Admin</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          No super admin exists yet. Claim the role for your account to manage the entire Vrbania
          platform.
        </p>
        <button
          onClick={() => claimMut.mutate()}
          disabled={claimMut.isPending}
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background press disabled:opacity-60"
        >
          {claimMut.isPending ? (
            <>
              <Spinner /> Claiming…
            </>
          ) : (
            "Claim Super Admin"
          )}
        </button>
      </div>
    );
  }

  // Logged-in non-admin
  if (!adminQ.data?.isAdmin) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <AlertCircle className="mx-auto mb-2 size-7 text-muted-foreground" />
        <p className="text-sm font-medium">You don't have admin access.</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Ask the existing super admin to grant you the admin role.
        </p>
      </div>
    );
  }

  const s = statsQ.data;
  const fmt = (n: number) => `₦${(n / 100).toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Platform Overview</h1>
        <p className="text-xs text-muted-foreground">All Vrbania metrics at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat icon={Users} label="Users" value={s?.users ?? "—"} accent />
        <Stat icon={Store} label="Brands" value={s?.brands ?? "—"} />
        <Stat icon={Package} label="Products" value={s?.products ?? "—"} />
        <Stat icon={ShoppingBag} label="Orders" value={s?.orders ?? "—"} />
        <Stat icon={Banknote} label="GMV" value={s ? fmt(s.gmv_cents) : "—"} />
        <Stat icon={AlertCircle} label="Pending payouts" value={s?.pending_payouts ?? "—"} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-base font-bold">Control center</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage users, roles, brand access, and platform-wide operations from one place.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Link
              to="/admin/users"
              className="rounded-2xl border border-border bg-background p-4 text-sm font-semibold text-foreground press"
            >
              Users &amp; roles
              <span className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                Grant access, remove roles <ArrowRight className="size-3" />
              </span>
            </Link>
            <div className="rounded-2xl border border-border bg-background p-4 text-sm font-semibold text-foreground">
              Super Admin ready
              <span className="mt-2 block text-xs font-normal text-muted-foreground">
                Backend claim flow is active and can be reassigned cleanly now.
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-background p-5">
          <h2 className="text-base font-bold">Watch list</h2>
          <div className="mt-4 space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center justify-between gap-4 rounded-xl bg-surface px-4 py-3">
              <span>Pending payouts</span>
              <span className="font-semibold text-foreground">{s?.pending_payouts ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl bg-surface px-4 py-3">
              <span>Open orders</span>
              <span className="font-semibold text-foreground">{s?.orders ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl bg-surface px-4 py-3">
              <span>Live brands</span>
              <span className="font-semibold text-foreground">{s?.brands ?? "—"}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof Users;
  label: string;
  value: number | string;
  accent?: boolean;
}) {
  return (
    <div className={`rounded-2xl p-5 ${accent ? "bg-foreground text-background" : "bg-surface"}`}>
      <Icon className={`mb-2 size-5 ${accent ? "" : "text-primary"}`} />
      <p
        className={`text-xs uppercase tracking-wider ${accent ? "opacity-80" : "text-muted-foreground"}`}
      >
        {label}
      </p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
