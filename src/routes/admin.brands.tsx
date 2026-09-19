import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  adminListBrands,
  adminSetBrandFlags,
  adminSeedStockBrands,
  checkIsAdmin,
} from "@/lib/admin.functions";
import { toast } from "sonner";
import { Spinner } from "@/components/Spinner";
import { CheckCircle2, Store, Ban, Sparkles } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/admin/brands")({
  component: AdminBrands,
});

function AdminBrands() {
  const adminQ = useQuery({ queryKey: ["is-admin"], queryFn: useServerFn(checkIsAdmin) });
  const listFn = useServerFn(adminListBrands);
  const setFlags = useServerFn(adminSetBrandFlags);
  const seedFn = useServerFn(adminSeedStockBrands);
  const qc = useQueryClient();
  const brandsQ = useQuery({
    queryKey: ["admin-brands"],
    queryFn: () => listFn(),
    enabled: adminQ.data?.isAdmin === true,
  });
  const [search, setSearch] = useState("");

  const mut = useMutation({
    mutationFn: (vars: { brand_id: string; verified: boolean; is_suspended: boolean }) =>
      setFlags({ data: vars }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-brands"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const seedMut = useMutation({
    mutationFn: () => seedFn(),
    onSuccess: (r) => {
      toast.success(`Seeded ${r.results.length} stock brands`);
      qc.invalidateQueries({ queryKey: ["admin-brands"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!adminQ.data?.isAdmin) return <p className="text-sm text-muted-foreground">Admins only.</p>;
  if (brandsQ.isLoading)
    return (
      <p className="text-sm text-muted-foreground">
        <Spinner /> Loading brands…
      </p>
    );

  const brands = (brandsQ.data?.brands ?? []).filter((b) =>
    !search ? true : (b.name + (b.owner_email ?? "")).toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Brand Management</h1>
          <p className="text-xs text-muted-foreground">{brands.length} storefronts</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => seedMut.mutate()}
            disabled={seedMut.isPending}
            className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-2 text-xs font-semibold text-background press disabled:opacity-60"
          >
            {seedMut.isPending ? <Spinner /> : <Sparkles className="size-3.5" />}
            Seed stock brands
          </button>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or owner email…"
            className="w-full max-w-xs rounded-full border border-border bg-background px-4 py-2 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-background">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Brand</th>
              <th className="px-4 py-3 hidden sm:table-cell">Owner</th>
              <th className="px-4 py-3 text-center">Products</th>
              <th className="px-4 py-3 text-center">Verified</th>
              <th className="px-4 py-3 text-center">Suspended</th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b) => (
              <tr key={b.id} className="border-t border-border align-middle">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {b.logo_url ? (
                      <img src={b.logo_url} alt="" className="size-9 rounded-lg object-cover" />
                    ) : (
                      <span className="inline-flex size-9 items-center justify-center rounded-lg bg-surface text-muted-foreground">
                        <Store className="size-4" />
                      </span>
                    )}
                    <div>
                      <p className="font-semibold leading-tight">{b.name}</p>
                      <p className="text-[11px] text-muted-foreground">/{b.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 hidden sm:table-cell text-xs text-muted-foreground">
                  {b.owner_email ?? "—"}
                </td>
                <td className="px-4 py-3 text-center tabular-nums">{b.product_count}</td>
                <td className="px-4 py-3 text-center">
                  <Toggle
                    checked={b.verified}
                    onChange={(v) =>
                      mut.mutate({ brand_id: b.id, verified: v, is_suspended: b.is_suspended })
                    }
                    label={
                      <span className="inline-flex items-center gap-1 text-[11px]">
                        <CheckCircle2 className="size-3 text-emerald-500" /> Verified
                      </span>
                    }
                  />
                </td>
                <td className="px-4 py-3 text-center">
                  <Toggle
                    checked={b.is_suspended}
                    danger
                    onChange={(v) =>
                      mut.mutate({ brand_id: b.id, verified: b.verified, is_suspended: v })
                    }
                    label={
                      <span className="inline-flex items-center gap-1 text-[11px]">
                        <Ban className="size-3 text-destructive" /> Suspend
                      </span>
                    }
                  />
                </td>
              </tr>
            ))}
            {brands.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No brands match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  danger,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 rounded-full transition-colors ${
          checked ? (danger ? "bg-destructive" : "bg-emerald-500") : "bg-border"
        }`}
      >
        <span
          className={`absolute top-0.5 size-4 rounded-full bg-background shadow transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-0.5"
          }`}
        />
      </button>
      <span className="text-muted-foreground">{label}</span>
    </label>
  );
}
