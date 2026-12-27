import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ArrowLeft, Box, ChevronRight, PackageCheck, Truck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCurrency } from "@/lib/currency-context";
import type { CartItem } from "@/lib/cart-context";

export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { title: "Orders & Tracking — Vrbania" },
      { name: "description", content: "Review past orders and track their current status." },
    ],
  }),
  component: OrdersPage,
});

type OrderRecord = {
  orderNumber: string;
  total: number;
  status: "Confirmed" | "Available for delivery" | "Out for delivery" | "Delivered" | "Rated";
  deliveryStage?:
    | "confirmed"
    | "available_for_delivery"
    | "out_for_delivery"
    | "delivered"
    | "rated";
  createdAt: string;
  itemCount: number;
  items?: CartItem[];
  email?: string;
  currency?: string;
  paymentMethod?: string;
  address?: {
    fullName?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    phone?: string;
  } | null;
  shipping?: number;
  tax?: number;
  subtotal?: number;
};

const STORAGE_KEY = "urbania.orders.v1";

function OrdersPage() {
  const navigate = useNavigate();
  const { format: formatPrice } = useCurrency();
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed: OrderRecord[] = raw ? JSON.parse(raw) : [];
      const fallback = (() => {
        const last = localStorage.getItem("urbania.last-order");
        if (!last) return [];
        try {
          const item = JSON.parse(last) as OrderRecord;
          return item?.orderNumber ? [item] : [];
        } catch {
          return [];
        }
      })();
      setOrders(parsed.length ? parsed : fallback);
    } catch {
      setOrders([]);
    }
  }, []);

  const sortedOrders = useMemo(
    () =>
      [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [orders],
  );

  const openOrder = (order: OrderRecord) => {
    localStorage.setItem("urbania.last-order", JSON.stringify(order));
    navigate({ to: "/order-confirmation", search: { ref: null } });
  };

  return (
    <MobileShell showSearch={false} hideTabs>
      <div className="px-5 pt-4 pb-28">
        <div className="relative mb-6 flex items-center justify-center">
          <button onClick={() => history.back()} className="absolute left-0 p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <h1 className="text-xl font-bold">Orders & Tracking</h1>
        </div>

        {sortedOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-surface p-8 text-center">
            <PackageCheck className="mx-auto mb-3 size-8 text-muted-foreground" strokeWidth={1.5} />
            <p className="text-sm font-medium text-foreground">No orders yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Once you place an order, it will appear here for tracking.
            </p>
            <Link
              to="/"
              className="mt-5 inline-block rounded-full bg-foreground px-5 py-2.5 text-xs font-semibold text-background"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedOrders.map((order) => {
              const stage = order.deliveryStage ?? "confirmed";
              const stageProgress: Record<string, number> = {
                confirmed: 18,
                available_for_delivery: 52,
                out_for_delivery: 78,
                delivered: 100,
                rated: 100,
              };
              const stageMessage: Record<string, string> = {
                confirmed: "Payment confirmed and order is queued",
                available_for_delivery:
                  "Available for delivery — an agent will contact you to schedule",
                out_for_delivery: "Out for delivery — your package is on the way",
                delivered: "Delivered to your address",
                rated: "Rated and complete",
              };

              return (
                <button
                  key={order.orderNumber}
                  type="button"
                  onClick={() => openOrder(order)}
                  className="w-full rounded-2xl border border-border bg-background p-4 text-left shadow-[0_1px_0_color-mix(in_oklab,var(--color-foreground)_5%,transparent)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        Order
                      </p>
                      <p className="mt-1 text-base font-bold text-foreground">
                        #{order.orderNumber}
                      </p>
                    </div>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary">
                      {order.status}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                    <Box className="size-3.5" strokeWidth={2} />
                    <span>
                      {order.itemCount} item{order.itemCount > 1 ? "s" : ""}
                    </span>
                    <span>·</span>
                    <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        Total
                      </p>
                      <p className="mt-1 text-lg font-bold tabular-nums">
                        {formatPrice(order.total)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <span>View</span>
                      <ChevronRight className="size-4" />
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl bg-surface p-2.5">
                    <div className="mb-2 h-2 overflow-hidden rounded-full bg-primary/10">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${stageProgress[stage] ?? 18}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Truck className="size-3.5 text-primary" strokeWidth={2} />
                      <span>{stageMessage[stage] ?? "Payment confirmed and order is queued"}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </MobileShell>
  );
}
