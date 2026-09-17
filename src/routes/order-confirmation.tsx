import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { Phone, Mail, PackageCheck, MapPin, Receipt, CreditCard } from "lucide-react";
import { useEffect, useState } from "react";
import { useCurrency } from "@/lib/currency-context";
import type { CartItem } from "@/lib/cart-context";

export const Route = createFileRoute("/order-confirmation")({
  head: () => ({
    meta: [
      { title: "Order Confirmed — Vrbania" },
      { name: "description", content: "Your order has been placed." },
    ],
  }),
  component: ConfirmPage,
});

type LastOrder = {
  orderNumber: string;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  itemCount: number;
  email?: string;
  currency?: string;
  paymentMethod?: string;
  address?: {
    fullName?: string;
    phone?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
  } | null;
  items?: CartItem[];
};

function ConfirmPage() {
  const { format: formatPrice } = useCurrency();
  const [order, setOrder] = useState<LastOrder | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("urbania.last-order");
      if (raw) setOrder(JSON.parse(raw));
    } catch {
      setOrder(null);
    }
  }, []);

  return (
    <MobileShell showSearch={false} hideTabs>
      <div className="px-5 pt-4 pb-32">
        <div className="mb-6 rounded-3xl border border-border bg-surface p-5">
          <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <PackageCheck className="size-7" />
          </div>
          <h1 className="text-xl font-bold">Order confirmed</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your order is locked in and your brand partners can now prepare fulfillment.
          </p>
          <div className="mt-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Order number</p>
              <p className="text-lg font-bold text-foreground">{order?.orderNumber ?? "—"}</p>
            </div>
            <span className="rounded-full bg-background px-3 py-1 text-[11px] font-semibold text-primary">
              Confirmed
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-background p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
            <Receipt className="size-4" /> Payment summary
          </h2>
          <div className="space-y-2 text-sm">
            <Row label="Subtotal" value={formatPrice(order?.subtotal ?? 0)} />
            <Row label="Shipping" value={formatPrice(order?.shipping ?? 0)} />
            <Row label="Tax" value={formatPrice(order?.tax ?? 0)} />
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-muted-foreground">
                {order?.itemCount ?? 0} item{(order?.itemCount ?? 0) > 1 ? "s" : ""}
              </span>
              <p className="text-base font-bold">
                Total <span className="ml-2">{formatPrice(order?.total ?? 0)}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4">
          <div className="rounded-2xl border border-border bg-background p-5">
            <h2 className="text-base font-bold">What happens next</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                • Payment confirmation is being processed through{" "}
                {order?.paymentMethod ?? "Paystack"}.
              </li>
              <li>
                • Your brands will start preparing each piece once stock and sizing are confirmed.
              </li>
              <li>• You’ll receive updates by email as soon as shipping begins.</li>
            </ul>
          </div>

          {order?.items?.length ? (
            <div className="rounded-2xl border border-border bg-background p-5">
              <h2 className="mb-3 text-base font-bold">Items in this order</h2>
              <div className="space-y-3">
                {order.items.map((item, index) => (
                  <div
                    key={`${item.productId}-${item.size}-${index}`}
                    className="flex items-start gap-3"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="size-16 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.brand} · Size {item.size} · Qty {item.qty}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.availability === "ready_to_ship"
                          ? "Ready to Ship"
                          : `Pre-order · ${item.leadTimeDays}d lead time`}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">
                      {formatPrice(item.unitPrice * item.qty)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-2xl border border-border bg-background p-5">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
              <MapPin className="size-4" /> Delivery details
            </h2>
            {order?.address ? (
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-foreground">{order.address.fullName}</p>
                <p className="text-muted-foreground">{order.address.street}</p>
                <p className="text-muted-foreground">
                  {order.address.city}, {order.address.state}
                </p>
                <p className="text-muted-foreground">{order.address.country}</p>
                {order.address.phone && (
                  <p className="text-muted-foreground">{order.address.phone}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Your delivery address will appear here after checkout.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-background p-5">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
              <CreditCard className="size-4" /> Contact & billing
            </h2>
            <div className="space-y-1 text-sm text-muted-foreground">
              <p>
                Email: <span className="font-medium text-foreground">{order?.email ?? "—"}</span>
              </p>
              <p>
                Currency:{" "}
                <span className="font-medium text-foreground">{order?.currency ?? "NGN"}</span>
              </p>
              <p>
                Payment method:{" "}
                <span className="font-medium text-foreground">
                  {order?.paymentMethod ?? "Paystack"}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-lg font-bold">Need help?</h2>
          <p className="mt-1 text-sm text-muted-foreground">Reach support for delivery or payment questions.</p>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center gap-3 text-[color:var(--color-heading)]">
              <Phone className="size-5 text-primary" strokeWidth={2} />
              <span className="font-semibold">+234-959-957-9999</span>
            </div>
            <div className="flex items-center gap-3 text-[color:var(--color-heading)]">
              <Mail className="size-5 text-primary" strokeWidth={2} />
              <span className="font-semibold underline">help@vrbania.com</span>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background p-4">
        <Link
          to="/"
          className="block w-full rounded-full bg-primary py-4 text-center text-base font-semibold text-primary-foreground"
        >
          Continue Shopping
        </Link>
      </div>
    </MobileShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-foreground">{label}</span>
      <span className="text-muted-foreground">{value}</span>
    </div>
  );
}
