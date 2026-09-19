import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listBrandOrders, updateOrderItemStatus } from "@/lib/brand.functions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/brand/orders")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/brand" });
  },
  component: OrdersPage,
});

type Status = "awaiting_balance" | "balance_paid" | "with_rider" | "delivered";
const STATUS_LABEL: Record<Status, string> = {
  awaiting_balance: "Preparing order",
  balance_paid: "Available for delivery",
  with_rider: "Out for delivery",
  delivered: "Delivered",
};
const NEXT: Record<Status, Status | null> = {
  awaiting_balance: "balance_paid",
  balance_paid: "with_rider",
  with_rider: "delivered",
  delivered: null,
};

function OrdersPage() {
  const fetchOrders = useServerFn(listBrandOrders);
  const update = useServerFn(updateOrderItemStatus);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["brand-orders"], queryFn: () => fetchOrders() });

  const mut = useMutation({
    mutationFn: (vars: { id: string; delivery_status: Status }) => update({ data: vars }),
    onSuccess: () => {
      toast.success("Status updated");
      qc.invalidateQueries({ queryKey: ["brand-orders"] });
      qc.invalidateQueries({ queryKey: ["brand-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (q.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const items = q.data?.items ?? [];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Orders</h1>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-surface p-10 text-center">
          <p className="text-sm text-muted-foreground">No orders yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((it) => {
            const status = it.delivery_status as Status;
            const next = NEXT[status];
            const orderNo =
              (it.orders as { order_number?: string } | null)?.order_number ??
              it.order_id.slice(0, 8);
            const total = ((it.qty * it.unit_price_cents) / 100).toFixed(2);
            return (
              <div
                key={it.id}
                className="flex flex-wrap items-center gap-4 rounded-2xl bg-surface p-4"
              >
                {it.product_image && (
                  <img src={it.product_image} alt="" className="size-16 rounded-lg object-cover" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Order #{orderNo}
                  </p>
                  <p className="font-semibold">{it.product_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {it.availability === "made_to_order"
                      ? `Made-to-order · ${it.lead_time_days}d lead`
                      : "Ready-to-ship"}
                    {it.size ? ` · Size ${it.size}` : ""} · Qty {it.qty} · ${total}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold">
                    {STATUS_LABEL[status]}
                  </span>
                  {next && (
                    <button
                      onClick={() => mut.mutate({ id: it.id, delivery_status: next })}
                      disabled={mut.isPending}
                      className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                    >
                      Mark {STATUS_LABEL[next]}
                    </button>
                  )}
                  {status === "balance_paid" && (
                    <p className="text-[10px] text-muted-foreground">
                      Dispatch agent will contact the customer to schedule delivery.
                    </p>
                  )}
                  {status === "with_rider" && (
                    <p className="text-[10px] text-muted-foreground">
                      Customer receives a tracking notification once the item is out for delivery.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
