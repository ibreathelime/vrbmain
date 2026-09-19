import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { useCart } from "@/lib/cart-context";
import { useCurrency } from "@/lib/currency-context";
import { ArrowLeft, ChevronRight, Plus, Minus } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { chargeWithPaystack, getPaystackKey } from "@/lib/paystack";
import { splitOrderByBrand } from "@/lib/commerce";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Vrbania" },
      {
        name: "description",
        content: "Review your items, add delivery details, and complete your Vrbania order.",
      },
    ],
  }),
  component: CheckoutPage,
});

const ADDR_KEY = "urbania.address.v1";

type Address = {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
};

function CheckoutPage() {
  const { items, updateQty, subtotal, clear } = useCart();
  const { format: formatPrice } = useCurrency();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [address, setAddress] = useState<Address | null>(null);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ADDR_KEY);
      if (raw) setAddress(JSON.parse(raw));
    } catch {
      setAddress(null);
    }
  }, []);

  const hasAddress = Boolean(
    address?.street && address?.city && address?.state && address?.country,
  );
  const serviceCharge = Math.round(subtotal * 0.03);
  const shipping = hasAddress && items.length ? 2500 : null;
  const tax = hasAddress ? Math.round(subtotal * 0.075) : null;
  const total = subtotal + (shipping ?? 0) + (tax ?? 0) + serviceCharge;
  const itemCount = items.reduce((s, i) => s + i.qty, 0);
  const brandBreakdown = splitOrderByBrand(
    items.map((item) => ({ brand: item.brand, qty: item.qty, unitPrice: item.unitPrice })),
  );

  const handlePlace = async () => {
    if (!user) {
      toast.error("Sign in to place your order");
      navigate({ to: "/sign-in", search: { redirect: "/checkout" } });
      return;
    }
    if (!address) {
      toast.error("Add a shipping address");
      return;
    }
    if (items.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    setPlacing(true);
    const orderNumber = "XX" + Math.random().toString(36).slice(2, 6).toUpperCase();
    try {
      let paymentRef: string | null = null;
      if (getPaystackKey()) {
        const toastId = toast.loading("Opening Paystack…");
        try {
          const res = await chargeWithPaystack({
            email: address.email || user.email || "",
            amountNaira: total,
            reference: `VRB-${orderNumber}-${Date.now()}`,
            metadata: { orderNumber, itemCount },
          });
          toast.dismiss(toastId);
          if (res.status !== "success") {
            toast.error("Payment cancelled");
            setPlacing(false);
            return;
          }
          paymentRef = res.reference;
        } catch (e) {
          toast.dismiss(toastId);
          toast.error((e as Error).message || "Payment failed");
          setPlacing(false);
          return;
        }
      } else {
        toast.message("Test mode — Paystack key not set. Skipping live charge.");
      }
      const orderRecord = {
        orderNumber,
        subtotal,
        shipping: shipping ?? 0,
        tax: tax ?? 0,
        serviceCharge,
        total,
        itemCount,
        email: user.email,
        address,
        items,
        brandBreakdown,
        paymentMethod: "Paystack",
        paymentRef,
        currency: "NGN",
        status: "Confirmed",
        deliveryStage: "confirmed",
        createdAt: new Date().toISOString(),
      };

      localStorage.setItem("urbania.last-order", JSON.stringify(orderRecord));

      const previousOrders = (() => {
        try {
          const raw = localStorage.getItem("urbania.orders.v1");
          return raw ? JSON.parse(raw) : [];
        } catch {
          return [];
        }
      })();

      localStorage.setItem("urbania.orders.v1", JSON.stringify([orderRecord, ...previousOrders]));
      clear();
      navigate({ to: "/order-confirmation" });
    } finally {
      setPlacing(false);
    }
  };

  return (
    <MobileShell showSearch={false} hideTabs>
      <div className="w-full px-5 pt-4 pb-32">
        <div className="relative mb-5 flex items-center justify-center">
          <button onClick={() => history.back()} className="absolute left-0 p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <h1 className="text-xl font-bold">Checkout</h1>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl bg-surface p-8 text-center text-sm text-muted-foreground">
            Your cart is empty.{" "}
            <Link to="/" className="text-primary underline">
              Continue shopping
            </Link>
          </div>
        ) : (
          <>
            {/* High-density item list, mirroring the Cart layout */}
            <div className="mb-5 space-y-3">
              {items.map((item) => (
                <div key={item.productId + item.size} className="flex items-start gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="size-16 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[13px] font-semibold uppercase tracking-tight text-[color:var(--color-heading)]">
                      {item.name}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {item.brand} · {item.size}
                    </p>
                    <p className="text-xs font-semibold text-[color:var(--color-price)]">
                      {formatPrice(item.unitPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateQty(item.productId, item.size, item.qty - 1)}
                      className="flex size-7 items-center justify-center rounded-md border border-foreground/15 press"
                    >
                      <Minus className="size-3" strokeWidth={2.5} />
                    </button>
                    <span className="w-5 text-center text-xs font-semibold tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      onClick={() => updateQty(item.productId, item.size, item.qty + 1)}
                      className="flex size-7 items-center justify-center rounded-md border border-foreground/15 press"
                    >
                      <Plus className="size-3" strokeWidth={2.5} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Inline shipping link */}
            <Link
              to="/shipping"
              className="mb-4 flex items-start justify-between rounded-2xl border border-border bg-background px-4 py-3 press"
            >
              <div className="min-w-0 pr-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Ship to
                </p>
                {address ? (
                  <p className="truncate text-sm font-semibold text-foreground">
                    {address.fullName} · {address.city}, {address.state}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">Add a shipping address</p>
                )}
              </div>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </Link>

            {/* Inline payment note */}
            <p className="text-[11px] leading-snug text-muted-foreground">
              Secure payments by <strong className="text-foreground">Paystack</strong> — card,
              transfer & USSD. Deposit authorized now; balance charged when pre-order items ship.
            </p>

            <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <SummaryRow label="Subtotal" value={formatPrice(subtotal)} />
              {hasAddress ? (
                <>
                  <SummaryRow label="Shipping" value={formatPrice(shipping ?? 0)} />
                  <SummaryRow label="Tax" value={formatPrice(tax ?? 0)} />
                  <SummaryRow label="Service charge" value={formatPrice(serviceCharge)} muted />
                </>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Shipping, tax, and service charge appear after you save a delivery address.
                </p>
              )}
            </div>
          </>
        )}
      </div>

      {items.length > 0 && (
        <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background px-4 pb-6 pt-3">
          <p className="mb-2 text-center text-xs tracking-tight text-muted-foreground">
            Total {hasAddress ? "(incl. tax & shipping)" : "(address needed for final fees)"}:{" "}
            <span className="font-semibold text-foreground tabular-nums">{formatPrice(total)}</span>
          </p>
          <button
            onClick={handlePlace}
            disabled={placing}
            className="block w-full rounded-full bg-primary py-4 text-center text-base font-semibold text-primary-foreground disabled:opacity-60"
          >
            {placing ? "Processing order…" : "Place Order"}
          </button>
        </div>
      )}
    </MobileShell>
  );
}

function SummaryRow({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className={muted ? "text-muted-foreground" : "font-semibold text-foreground"}>
        {value}
      </span>
    </div>
  );
}
