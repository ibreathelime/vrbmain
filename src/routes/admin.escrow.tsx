import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  adminEscrowSummary,
  adminListPayouts,
  adminSetPayoutStatus,
  checkIsAdmin,
} from "@/lib/admin.functions";
import { toast } from "sonner";
import { Spinner } from "@/components/Spinner";
import { Snowflake, Banknote, Check, X } from "lucide-react";

export const Route = createFileRoute("/admin/escrow")({
  component: AdminEscrow,
});

const fmt = (cents: number, currency = "NGN") =>
  `${currency === "NGN" ? "₦" : "$"}${(cents / 100).toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;

function AdminEscrow() {
  const adminQ = useQuery({ queryKey: ["is-admin"], queryFn: useServerFn(checkIsAdmin) });
  const summaryFn = useServerFn(adminEscrowSummary);
  const listFn = useServerFn(adminListPayouts);
  const setStatus = useServerFn(adminSetPayoutStatus);
  const qc = useQueryClient();

  const summaryQ = useQuery({
    queryKey: ["admin-escrow"],
    queryFn: () => summaryFn(),
    enabled: adminQ.data?.isAdmin === true,
  });
  const payoutsQ = useQuery({
    queryKey: ["admin-payouts"],
    queryFn: () => listFn(),
    enabled: adminQ.data?.isAdmin === true,
  });

  const mut = useMutation({
    mutationFn: (vars: {
      payout_id: string;
      status: "requested" | "frozen" | "paid" | "rejected";
      notes?: string;
    }) => setStatus({ data: vars }),
    onSuccess: (_, v) => {
      toast.success(`Payout marked ${v.status}`);
      qc.invalidateQueries({ queryKey: ["admin-payouts"] });
      qc.invalidateQueries({ queryKey: ["admin-escrow"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!adminQ.data?.isAdmin) return <p className="text-sm text-muted-foreground">Admins only.</p>;

  const s = summaryQ.data;
  const payouts = payoutsQ.data?.payouts ?? [];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Escrow & Payout Controls</h1>
        <p className="text-xs text-muted-foreground">Hold, release, or freeze vendor payouts.</p>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Card label="Requested (held)" value={s ? fmt(s.requested_cents) : "—"} accent />
        <Card label="Frozen (disputed)" value={s ? fmt(s.frozen_cents) : "—"} danger />
        <Card label="Released" value={s ? fmt(s.paid_cents) : "—"} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-background">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Brand</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Requested</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {payoutsQ.isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  <Spinner /> Loading…
                </td>
              </tr>
            ) : payouts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No payouts yet.
                </td>
              </tr>
            ) : (
              payouts.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="px-4 py-3 font-semibold">{p.brand_name ?? "—"}</td>
                  <td className="px-4 py-3 tabular-nums">{fmt(p.amount_cents, p.currency)}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={p.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(p.requested_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap items-center gap-1.5">
                      {p.status !== "frozen" && (
                        <button
                          onClick={() => mut.mutate({ payout_id: p.id, status: "frozen" })}
                          className="inline-flex items-center gap-1 rounded-full border border-destructive/40 px-2.5 py-1 text-[11px] font-semibold text-destructive hover:bg-destructive/10"
                        >
                          <Snowflake className="size-3" /> Freeze
                        </button>
                      )}
                      {p.status !== "paid" && (
                        <button
                          onClick={() => mut.mutate({ payout_id: p.id, status: "paid" })}
                          className="inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background"
                        >
                          <Check className="size-3" /> Release
                        </button>
                      )}
                      {p.status === "frozen" && (
                        <button
                          onClick={() => mut.mutate({ payout_id: p.id, status: "requested" })}
                          className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold"
                        >
                          Unfreeze
                        </button>
                      )}
                      {p.status === "requested" && (
                        <button
                          onClick={() => mut.mutate({ payout_id: p.id, status: "rejected" })}
                          className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold text-muted-foreground"
                        >
                          <X className="size-3" /> Reject
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Card({
  label,
  value,
  accent,
  danger,
}: {
  label: string;
  value: string;
  accent?: boolean;
  danger?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-5 ${
        danger
          ? "bg-destructive/10 text-destructive"
          : accent
            ? "bg-foreground text-background"
            : "bg-surface"
      }`}
    >
      <Banknote className="mb-2 size-5 opacity-80" />
      <p className="text-xs uppercase tracking-wider opacity-80">{label}</p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    requested: "bg-amber-500/15 text-amber-600",
    frozen: "bg-destructive/15 text-destructive",
    paid: "bg-emerald-500/15 text-emerald-600",
    rejected: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${map[status] ?? "bg-surface"}`}
    >
      {status}
    </span>
  );
}
