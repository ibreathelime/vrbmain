import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { useCart } from "@/lib/cart-context";
import { useCurrency } from "@/lib/currency-context";
import { Minus, Plus, Check, ShoppingBag, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Spinner } from "@/components/Spinner";

export const Route = createFileRoute("/bag")({
  head: () => ({
    meta: [
      { title: "Cart — Vrbania" },
      { name: "description", content: "Review items in your cart and proceed to checkout." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, updateQty, removeItem } = useCart();
  const { format: formatPrice } = useCurrency();
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [checkingOut, setCheckingOut] = useState(false);

  const keyOf = (productId: string, size: string) => `${productId}::${size}`;
  const isSelected = useCallback((k: string) => selected[k] !== false, [selected]);
  const toggle = (k: string) => setSelected((s) => ({ ...s, [k]: s[k] === false ? true : false }));

  const { subtotal, selectedCount } = useMemo(() => {
    let sub = 0;
    let count = 0;
    for (const i of items) {
      if (isSelected(keyOf(i.productId, i.size))) {
        sub += i.unitPrice * i.qty;
        count += i.qty;
      }
    }
    return {
      subtotal: sub,
      selectedCount: count,
    };
  }, [items, isSelected]);

  return (
    <MobileShell showSearch={false}>
      <div className="w-full px-5 pt-5 pb-36">
        <div className="mb-5">
          <h1 className="text-lg font-bold tracking-tight text-[color:var(--color-heading)]">
            Cart
          </h1>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {items.length > 0
              ? `${items.length} item${items.length > 1 ? "s" : ""} in your bag`
              : ""}
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-surface p-10 text-center">
            <ShoppingBag className="mx-auto mb-3 size-8 text-muted-foreground" strokeWidth={1.5} />
            <p className="text-sm font-medium text-foreground">Your cart is empty</p>
            <p className="mt-1 text-xs text-muted-foreground">Items you add will show up here.</p>
            <Link
              to="/"
              className="mt-5 inline-block rounded-full bg-foreground px-5 py-2.5 text-xs font-semibold text-background press"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const k = keyOf(item.productId, item.size);
              const checked = isSelected(k);
              return (
                <div
                  key={k}
                  className={`group relative overflow-hidden rounded-2xl border bg-background p-3 shadow-[0_1px_0_color-mix(in_oklab,var(--color-foreground)_5%,transparent)] transition-all animate-fade-in ${
                    checked ? "border-border" : "border-border/50 opacity-60"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => toggle(k)}
                      aria-pressed={checked}
                      aria-label={checked ? "Uncheck item" : "Check item"}
                      className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-md border-2 press transition-colors ${
                        checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/40 bg-background"
                      }`}
                    >
                      {checked && <Check className="size-3.5" strokeWidth={3} />}
                    </button>

                    <Link to="/product/$id" params={{ id: item.productId }} className="shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="size-20 rounded-xl object-cover transition-transform group-hover:scale-[1.03]"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to="/product/$id"
                          params={{ id: item.productId }}
                          className="min-w-0 flex-1"
                        >
                          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[color:var(--color-heading)]">
                            {item.name}
                          </h3>
                        </Link>
                        <button
                          onClick={() => removeItem(item.productId, item.size)}
                          aria-label="Remove item"
                          className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive press"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="font-medium">{item.brand}</span>
                        <span aria-hidden>•</span>
                        <span className="rounded-md bg-surface px-1.5 py-0.5 font-semibold text-foreground">
                          Size {item.size}
                        </span>
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-2">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            Total
                          </p>
                          <p className="text-base font-bold tabular-nums text-[color:var(--color-price)]">
                            {formatPrice(item.unitPrice * item.qty)}
                          </p>
                        </div>
                        <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background p-1">
                          <button
                            onClick={() => updateQty(item.productId, item.size, item.qty - 1)}
                            aria-label="Decrease"
                            disabled={item.qty <= 1}
                            className="flex size-7 items-center justify-center rounded-full press hover:bg-surface disabled:opacity-40"
                          >
                            <Minus className="size-3.5" strokeWidth={2.5} />
                          </button>
                          <span className="min-w-6 text-center text-sm font-bold tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            onClick={() => updateQty(item.productId, item.size, item.qty + 1)}
                            aria-label="Increase"
                            className="flex size-7 items-center justify-center rounded-full press hover:bg-surface"
                          >
                            <Plus className="size-3.5" strokeWidth={2.5} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div
          className="fixed left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background/95 px-5 pt-3 backdrop-blur-md"
          style={{
            bottom: "calc(78px + env(safe-area-inset-bottom))",
            paddingBottom: "max(0.8rem, env(safe-area-inset-bottom))",
          }}
        >
          <div className="mb-2 flex items-baseline justify-between text-xs tracking-tight text-muted-foreground">
            <span>
              {selectedCount} selected · subtotal {formatPrice(subtotal)}
            </span>
            <span className="text-[11px]">final fees at checkout</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-lg font-bold tabular-nums">{formatPrice(subtotal)}</p>
            <Link
              to="/checkout"
              onClick={() => setCheckingOut(true)}
              className="flex-1 rounded-full bg-primary py-3.5 text-center text-sm font-semibold text-primary-foreground press"
            >
              {checkingOut ? (
                <span className="inline-flex items-center gap-2">
                  <Spinner /> Opening checkout…
                </span>
              ) : (
                "Proceed to Checkout"
              )}
            </Link>
          </div>
        </div>
      )}
    </MobileShell>
  );
}
