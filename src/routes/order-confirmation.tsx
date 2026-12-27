import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import {
  Phone,
  Mail,
  PackageCheck,
  MapPin,
  Receipt,
  CreditCard,
  Star,
  ArrowLeft,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCurrency } from "@/lib/currency-context";
import type { CartItem } from "@/lib/cart-context";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/order-confirmation")({
  validateSearch: (search: Record<string, unknown>) => ({
    ref: typeof search.ref === "string" && search.ref ? search.ref : null,
  }),
  head: () => ({
    meta: [
      { title: "Order Confirmed — Vrbania" },
      { name: "description", content: "Your order has been placed." },
    ],
  }),
  component: ConfirmPage,
});

type BrandSplit = {
  brand: string;
  brandSlug: string;
  subtotalCents: number;
  feeCents: number;
  netCents: number;
};

type LastOrder = {
  orderNumber: string;
  subtotal: number;
  shipping: number;
  tax: number;
  serviceCharge?: number;
  total: number;
  itemCount: number;
  email?: string;
  currency?: string;
  paymentMethod?: string;
  payment_status?: string;
  address?: {
    fullName?: string;
    phone?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
  } | null;
  items?: CartItem[];
  brandBreakdown?: BrandSplit[];
  deliveryStage?:
    | "confirmed"
    | "available_for_delivery"
    | "out_for_delivery"
    | "delivered"
    | "rated";
  status?: string;
};

function ConfirmPage() {
  const { ref } = Route.useSearch();
  const { format: formatPrice } = useCurrency();
  const [order, setOrder] = useState<LastOrder | null>(null);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [reviewSaved, setReviewSaved] = useState(false);

  useEffect(() => {
    if (!ref) {
      setOrder(null);
      return;
    }

    let cancelled = false;

    const loadOrder = async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("paystack_reference", ref)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.error("Failed to load order by reference", error);
        setOrder(null);
        return;
      }

      if (!data) {
        setOrder(null);
        return;
      }

      const shippingAddress =
        typeof data.shipping_address === "object" && data.shipping_address
          ? (data.shipping_address as Record<string, unknown>)
          : {};

      setOrder({
        orderNumber: String(data.order_number ?? "—"),
        subtotal: Number(data.subtotal_cents ?? 0) / 100,
        shipping: Number(data.shipping_cents ?? 0) / 100,
        tax: Number(data.tax_cents ?? 0) / 100,
        total: Number(data.total_cents ?? 0) / 100,
        itemCount: 0,
        email: typeof data.user_id === "string" ? undefined : undefined,
        currency: data.currency ?? "NGN",
        paymentMethod: "Paystack",
        payment_status: typeof data.payment_status === "string" ? data.payment_status : undefined,
        address: {
          fullName:
            typeof shippingAddress.full_name === "string" ? shippingAddress.full_name : undefined,
          phone: typeof shippingAddress.phone === "string" ? shippingAddress.phone : undefined,
          street: typeof shippingAddress.street === "string" ? shippingAddress.street : undefined,
          city: typeof shippingAddress.city === "string" ? shippingAddress.city : undefined,
          state: typeof shippingAddress.state === "string" ? shippingAddress.state : undefined,
          country:
            typeof shippingAddress.country === "string" ? shippingAddress.country : undefined,
        },
        status: typeof data.status === "string" ? data.status : undefined,
      });
    };

    void loadOrder();

    const interval = setInterval(() => {
      void loadOrder();
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [ref]);

  const isPaymentPending = !order || (order.payment_status ?? order.status) !== "paid";

  const stageMeta = useMemo(() => {
    const stage = order?.deliveryStage ?? "confirmed";
    const map = {
      confirmed: {
        label: isPaymentPending ? "Confirming payment..." : "Confirmed",
        progress: isPaymentPending ? 12 : 18,
        note: isPaymentPending
          ? "We are confirming your payment with Paystack before the order is released to the brand partners."
          : "Payment confirmed. Brands are preparing your order.",
      },
      available_for_delivery: {
        label: "Available for delivery",
        progress: 52,
        note: "Your package is ready for dispatch and an agent will contact you to schedule delivery.",
      },
      out_for_delivery: {
        label: "Out for delivery",
        progress: 78,
        note: "Your rider is on the way. Keep your phone nearby for the delivery window.",
      },
      delivered: {
        label: "Delivered",
        progress: 100,
        note: "Your order has reached you. Please rate the brand before your next purchase.",
      },
      rated: { label: "Rated", progress: 100, note: "Thank you for sharing your feedback." },
    } as const;
    return map[stage] ?? map.confirmed;
  }, [order?.deliveryStage, isPaymentPending]);

  const handleSubmitReview = () => {
    if (!order || rating === 0) return;
    const key = "urbania.brand-ratings.v1";
    const existing = (() => {
      try {
        return JSON.parse(localStorage.getItem(key) ?? "[]");
      } catch {
        return [];
      }
    })();

    const record = {
      orderNumber: order.orderNumber,
      brand: order.items?.[0]?.brand ?? "Vrbania brand",
      rating,
      review,
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(key, JSON.stringify([record, ...existing]));
    setReviewSaved(true);
    setOrder((prev) => (prev ? { ...prev, deliveryStage: "rated", status: "Rated" } : prev));
  };

  return (
    <MobileShell showSearch={false} hideTabs>
      <div className="px-5 pt-4 pb-32">
        <div className="relative mb-6 flex items-center justify-center">
          <button onClick={() => history.back()} className="absolute left-0 p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <h1 className="text-xl font-bold">Order confirmed</h1>
        </div>

        <div className="mb-6 rounded-3xl border border-border bg-surface p-5">
          <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <PackageCheck className="size-7" />
          </div>
          <h1 className="text-xl font-bold">
            {isPaymentPending ? "Confirming payment..." : "Order confirmed"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isPaymentPending
              ? "We are verifying your payment. This page updates automatically once the payment is marked paid."
              : "Your order is locked in and your brand partners can now prepare fulfillment."}
          </p>
          <div className="mt-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Order number
              </p>
              <p className="text-lg font-bold text-foreground">{order?.orderNumber ?? "—"}</p>
            </div>
            <span className="rounded-full bg-background px-3 py-1 text-[11px] font-semibold text-primary">
              {isPaymentPending ? "Pending" : "Confirmed"}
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
            {(order?.serviceCharge ?? 0) > 0 && (
              <Row label="Service charge" value={formatPrice(order?.serviceCharge ?? 0)} />
            )}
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

        <div className="mt-6 rounded-2xl border border-border bg-background p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-bold">Delivery progress</h2>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary uppercase tracking-[0.18em]">
              {stageMeta.label}
            </span>
          </div>
          <div className="mb-3 h-2 overflow-hidden rounded-full bg-primary/10">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${stageMeta.progress}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground">{stageMeta.note}</p>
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
                • Once a package is ready for delivery, you’ll receive a notification and a delivery
                agent will contact you to schedule the drop-off.
              </li>
              <li>
                • When the brand marks an item out for delivery, it appears inside your tracking
                progress bar for real-time updates.
              </li>
              <li>• After delivery, you can rate the brand and share feedback.</li>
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

          {(order?.deliveryStage === "delivered" || order?.deliveryStage === "rated") &&
            !reviewSaved && (
              <div className="rounded-2xl border border-border bg-background p-5">
                <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
                  <Star className="size-4" /> Rate this brand
                </h2>
                <div className="mb-3 flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                      className={`rounded-full border p-2 ${rating >= star ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}
                    >
                      <Star className="size-4 fill-current" />
                    </button>
                  ))}
                </div>
                <textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Tell us how the delivery experience was."
                  className="min-h-24 w-full rounded-2xl border border-border bg-surface p-3 text-sm outline-none ring-0 placeholder:text-muted-foreground"
                />
                <button
                  type="button"
                  onClick={handleSubmitReview}
                  disabled={rating === 0}
                  className="mt-3 w-full rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                >
                  Submit rating
                </button>
              </div>
            )}

          {reviewSaved && (
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm text-primary">
              Thanks for your feedback. Your brand rating has been saved.
            </div>
          )}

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
          <p className="mt-1 text-sm text-muted-foreground">
            Reach support for delivery or payment questions.
          </p>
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
