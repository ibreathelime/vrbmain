import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  getPayoutAccount,
  upsertPayoutAccount,
  listPayouts,
  requestPayout,
  getBrandStats,
} from "@/lib/brand.functions";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";
import { Banknote, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/brand/payouts")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/brand" });
  },
  component: PayoutsPage,
});

function PayoutsPage() {
  const acctFn = useServerFn(getPayoutAccount);
  const saveAcct = useServerFn(upsertPayoutAccount);
  const payoutsFn = useServerFn(listPayouts);
  const requestFn = useServerFn(requestPayout);
  const statsFn = useServerFn(getBrandStats);
  const qc = useQueryClient();

  const acctQ = useQuery({ queryKey: ["payout-account"], queryFn: () => acctFn() });
  const payoutsQ = useQuery({ queryKey: ["payouts"], queryFn: () => payoutsFn() });
  const statsQ = useQuery({ queryKey: ["brand-stats"], queryFn: () => statsFn() });

  const [acct, setAcct] = useState({ bank_name: "", account_number: "", account_name: "" });
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  const saveAcctMut = useMutation({
    mutationFn: () => saveAcct({ data: acct }),
    onSuccess: () => {
      toast.success("Payout account saved");
      qc.invalidateQueries({ queryKey: ["payout-account"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reqMut = useMutation({
    mutationFn: () =>
      requestFn({ data: { amount_cents: Math.round(parseFloat(amount || "0") * 100), notes } }),
    onSuccess: () => {
      toast.success("Payout requested");
      setAmount("");
      setNotes("");
      qc.invalidateQueries({ queryKey: ["payouts"] });
      qc.invalidateQueries({ queryKey: ["brand-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const account = acctQ.data?.account;
  const formAcct = account ?? acct;
  const editingAcct = account
    ? {
        bank_name: account.bank_name,
        account_number: account.account_number,
        account_name: account.account_name,
      }
    : acct;

  const fmt = (c: number) => `₦${(c / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Payouts</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your earnings and request payouts. Transfers are processed via Paystack to the bank
          account on file.
        </p>
      </div>

      {statsQ.data && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Available" value={fmt(statsQ.data.available_cents)} accent />
          <Stat label="Pending request" value={fmt(statsQ.data.pending_payout_cents)} />
          <Stat label="Paid out" value={fmt(statsQ.data.paid_out_cents)} />
        </div>
      )}

      <section className="rounded-2xl bg-surface p-6">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
          <Banknote className="size-5" /> Payout account
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveAcctMut.mutate();
          }}
          className="grid gap-3 sm:grid-cols-3"
        >
          <Field
            label="Bank name"
            value={editingAcct.bank_name}
            onChange={(v) => setAcct({ ...editingAcct, bank_name: v })}
            placeholder="GTBank"
          />
          <Field
            label="Account number"
            value={editingAcct.account_number}
            onChange={(v) => setAcct({ ...editingAcct, account_number: v })}
            placeholder="0123456789"
          />
          <Field
            label="Account name"
            value={editingAcct.account_name}
            onChange={(v) => setAcct({ ...editingAcct, account_name: v })}
            placeholder="Brand Ltd."
          />
          <button
            disabled={saveAcctMut.isPending}
            className="sm:col-span-3 mt-1 inline-flex w-full justify-center rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {saveAcctMut.isPending ? "Saving…" : account ? "Update account" : "Save account"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl bg-surface p-6">
        <h2 className="mb-2 text-base font-bold">Request a payout</h2>
        {!account ? (
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <AlertCircle className="size-4" /> Add a payout account first.
          </p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              reqMut.mutate();
            }}
            className="grid gap-3 sm:grid-cols-3"
          >
            <Field
              label="Amount (NGN)"
              value={amount}
              onChange={setAmount}
              placeholder="50000"
              type="number"
            />
            <div className="sm:col-span-2">
              <Field
                label="Notes (optional)"
                value={notes}
                onChange={setNotes}
                placeholder="Reference or notes"
              />
            </div>
            <button
              disabled={reqMut.isPending || !amount}
              className="sm:col-span-3 inline-flex justify-center rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {reqMut.isPending ? "Submitting…" : "Request payout"}
            </button>
          </form>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-base font-bold">Payout history</h2>
        {(payoutsQ.data?.payouts ?? []).length === 0 ? (
          <p className="rounded-2xl bg-surface p-6 text-sm text-muted-foreground">
            No payouts requested yet.
          </p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left">
                <tr>
                  <th className="px-4 py-3 font-semibold">Requested</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Reference</th>
                </tr>
              </thead>
              <tbody>
                {payoutsQ.data!.payouts.map((p) => (
                  <tr key={p.id} className="border-t border-border">
                    <td className="px-4 py-3">{new Date(p.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 font-semibold">{fmt(p.amount_cents)}</td>
                    <td className="px-4 py-3 capitalize">{p.status}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.reference ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div
      className={`rounded-2xl p-5 ${accent ? "bg-primary text-primary-foreground" : "bg-surface"}`}
    >
      <p
        className={`text-xs uppercase tracking-wider ${accent ? "opacity-80" : "text-muted-foreground"}`}
      >
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required
        className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm focus:border-primary focus:outline-none"
      />
    </label>
  );
}
