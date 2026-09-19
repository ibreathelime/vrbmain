import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { getProduct, getBrand } from "@/lib/data";
import { useState, useEffect } from "react";
import { ArrowLeft, Ruler, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { toast } from "sonner";
import { useCurrency } from "@/lib/currency-context";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const RECENT_KEY = "vrbania.recently-viewed.v1";

export const Route = createFileRoute("/product/$id")({
  loader: ({ params }) => {
    const product = getProduct(params.id);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.product.name ?? "Product"} — Vrbania` },
      { name: "description", content: loaderData?.product.description ?? "" },
      { property: "og:title", content: loaderData?.product.name },
      { property: "og:image", content: loaderData?.product.image },
    ],
    links: [{ rel: "canonical", href: `/product/${loaderData?.product.id ?? ""}` }],
  }),
  notFoundComponent: () => (
    <MobileShell hideTabs showSearch={false}>
      <div className="p-6 text-center">
        <p className="text-sm text-muted-foreground">Product not found.</p>
        <Link to="/" className="mt-4 inline-block underline">
          Back home
        </Link>
      </div>
    </MobileShell>
  ),
  errorComponent: ({ error }) => (
    <MobileShell hideTabs showSearch={false}>
      <div className="p-6 text-center text-sm text-muted-foreground">{error.message}</div>
    </MobileShell>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { product } = Route.useLoaderData();
  const brand = getBrand(product.brandSlug);
  const hasSizes = product.sizes && product.sizes.length > 0;
  const defaultSize = hasSizes ? "" : "OS";
  const gallery = (
    product.images && product.images.length > 0 ? product.images : [product.image]
  ).filter(Boolean);
  const [selectedImage, setSelectedImage] = useState<string>(gallery[0] ?? product.image);
  const [qty, setQty] = useState(1);
  const [unitSizes, setUnitSizes] = useState<string[]>([defaultSize]);
  const [fitOpen, setFitOpen] = useState(false);
  const { addItem } = useCart();
  const navigate = useNavigate();
  const { format: formatPrice } = useCurrency();

  useEffect(() => {
    setSelectedImage(gallery[0] ?? product.image);
  }, [gallery, product.image]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      const next = [product.id, ...parsed.filter((id) => id !== product.id)].slice(0, 12);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      return;
    }
  }, [product.id]);

  // Keep per-unit size array in sync with qty
  useEffect(() => {
    setUnitSizes((prev) => {
      if (prev.length === qty) return prev;
      if (qty > prev.length) {
        return [...prev, ...Array(qty - prev.length).fill(prev[prev.length - 1] ?? defaultSize)];
      }
      return prev.slice(0, qty);
    });
  }, [qty, defaultSize]);

  const setUnitSize = (idx: number, s: string) =>
    setUnitSizes((prev) => prev.map((v, i) => (i === idx ? s : v)));

  const addAll = () => {
    // group by size, push each group as its own cart line
    const groups = new Map<string, number>();
    for (const s of unitSizes) groups.set(s, (groups.get(s) ?? 0) + 1);
    for (const [size, count] of groups) {
      addItem({
        productId: product.id,
        name: product.name,
        brand: product.brand,
        image: product.image,
        unitPrice: product.price,
        size,
        qty: count,
        availability: product.availability,
        leadTimeDays: product.leadTimeDays,
        depositPercent: product.depositPercent,
      });
    }
  };

  const handleAddToCart = () => {
    if (hasSizes && unitSizes.some((s) => !s)) {
      toast.error("Please choose a size for every item");
      return;
    }
    addAll();
    toast.success(`Added ${qty} item${qty > 1 ? "s" : ""} to cart`);
  };

  const handleCheckout = () => {
    if (hasSizes && unitSizes.some((s) => !s)) {
      toast.error("Please choose a size for every item");
      return;
    }
    addAll();
    navigate({ to: "/checkout" });
  };

  return (
    <MobileShell showSearch={false} hideTabs>
      <div className="px-5 pt-4">
        <button onClick={() => history.back()} className="mb-2 p-1" aria-label="Back">
          <ArrowLeft className="size-6" strokeWidth={1.75} />
        </button>

        <div className="space-y-3">
          <div className="aspect-square w-full overflow-hidden rounded-2xl bg-surface">
            <img src={selectedImage} alt={product.name} className="size-full object-cover" />
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {gallery.map((img, index) => {
              const active = img === selectedImage;
              return (
                <button
                  key={`${img}-${index}`}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border bg-surface press ${
                    active
                      ? "border-foreground shadow-[0_0_0_2px_rgba(0,0,0,0.08)]"
                      : "border-border"
                  }`}
                  aria-label={`View product image ${index + 1}`}
                >
                  <img
                    src={img}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    className="size-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <h1 className="text-xl font-bold leading-tight text-[color:var(--color-heading)]">
            {product.name}
          </h1>
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <span>Brand:</span>
            <Link
              to="/brands/$slug"
              params={{ slug: product.brandSlug }}
              className="font-medium text-foreground underline-offset-2 hover:underline"
            >
              {product.brand}
            </Link>
            {brand?.verified && <VerifiedBadge size="xs" />}
          </div>
          <div className="flex items-center gap-3">
            <p className="text-2xl font-bold text-[color:var(--color-price)]">
              {formatPrice(product.price)}
            </p>
            <AvailabilityBadge
              availability={product.availability}
              leadTimeDays={product.leadTimeDays}
            />
          </div>

          {product.availability === "made_to_order" && (
            <div className="rounded-xl bg-[color:var(--color-warning)]/10 p-3 text-xs text-foreground">
              This piece is available on pre-order. Pay a <strong>{product.depositPercent}%</strong>{" "}
              deposit now ({formatPrice((product.price * product.depositPercent) / 100)}). The
              balance is charged when it ships, in approximately{" "}
              <strong>{product.leadTimeDays} days</strong>.
            </div>
          )}

          <p className="text-sm leading-relaxed text-foreground/80">{product.description}</p>

          {/* Quantity + per-unit size selection */}
          <div className="pt-2">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-bold text-[color:var(--color-heading)]">Quantity</span>
              <button
                type="button"
                onClick={() => setFitOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[color:var(--color-heading)] underline-offset-2 hover:underline"
              >
                <Ruler className="size-4" /> Fit Guide
              </button>
            </div>
            <div className="inline-flex items-center gap-1 rounded-full border-2 border-foreground/15 px-2 py-1">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-1 press"
              >
                <Minus className="size-4" strokeWidth={2.5} />
              </button>
              <span className="min-w-6 text-center text-sm font-bold tabular-nums">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                className="p-1 press"
              >
                <Plus className="size-4" strokeWidth={2.5} />
              </button>
            </div>
          </div>

          <div className="pt-2">
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
              {qty > 1 ? "Sizes (per item)" : "Size"}
            </span>
            <div className="space-y-2">
              {unitSizes.map((selected, idx) => (
                <div key={idx} className="rounded-2xl border border-border bg-surface/40 p-2">
                  {qty > 1 && (
                    <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Item {idx + 1}
                    </p>
                  )}
                  <div className="grid grid-cols-5 gap-1.5">
                    {product.sizes.map((s: string) => {
                      const active = selected === s;
                      return (
                        <button
                          key={s}
                          onClick={() => setUnitSize(idx, s)}
                          aria-pressed={active}
                          className={`rounded-full border py-2 text-xs font-semibold press transition-colors ${
                            active
                              ? "border-foreground bg-foreground text-background"
                              : "border-border bg-background text-foreground hover:border-foreground/40"
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Accordion type="single" collapsible className="pt-4">
            <AccordionItem
              value="return-policy"
              className="rounded-2xl border border-border bg-surface/50 px-4"
            >
              <AccordionTrigger className="group text-sm font-semibold text-[color:var(--color-heading)] hover:no-underline [&>svg]:hidden">
                <span>Return &amp; Adjustment Policy</span>
                <span className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-full border border-border text-foreground">
                  <Plus className="size-4 group-data-[state=open]:hidden" strokeWidth={2.5} />
                  <Minus
                    className="hidden size-4 group-data-[state=open]:block"
                    strokeWidth={2.5}
                  />
                </span>
              </AccordionTrigger>
              <AccordionContent className="space-y-2 text-xs leading-relaxed text-foreground/80">
                <p>
                  <strong className="text-foreground">Ready-to-wear:</strong> returns accepted
                  within 48 hours of delivery, provided the plastic security tag remains intact and
                  the item is unworn.
                </p>
                <p>
                  <strong className="text-foreground">Security tags:</strong> any item with a
                  removed or tampered tag is final sale and cannot be refunded or exchanged.
                </p>
                <p>
                  <strong className="text-foreground">Made-to-order:</strong> custom fits are
                  non-refundable. We offer adjustment-only service — the brand will alter the piece
                  once at no cost within 14 days of delivery.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      <div className="h-32" />

      <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background p-4">
        <div className="flex items-center gap-2">
          <button
            onClick={handleAddToCart}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-foreground bg-background px-4 py-3 text-sm font-semibold text-foreground press hover:bg-surface"
          >
            <ShoppingBag className="size-4" strokeWidth={2} />
            Add
          </button>
          <button
            onClick={handleCheckout}
            className="flex-1 rounded-full bg-primary py-4 text-sm font-semibold text-primary-foreground press shadow-[0_16px_34px_-22px_color-mix(in_oklab,var(--color-primary)_65%,transparent)]"
          >
            Proceed · {formatPrice(product.price * qty)}
          </button>
        </div>
      </div>

      {fitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/60 p-4 sm:items-center"
          onClick={() => setFitOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-2xl bg-background p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-[color:var(--color-heading)]">
                Fit Guide — {product.brand}
              </h3>
              <button
                onClick={() => setFitOpen(false)}
                aria-label="Close"
                className="rounded-full p-1 text-muted-foreground hover:bg-surface"
              >
                ✕
              </button>
            </div>
            {product.sizeChartUrl ? (
              <img
                src={product.sizeChartUrl}
                alt={`${product.brand} size chart`}
                className="w-full rounded-xl border border-border object-contain"
              />
            ) : (
              <div className="rounded-xl bg-surface p-6 text-center text-sm text-muted-foreground">
                {product.brand} hasn't uploaded a size chart for this item yet. Reach out via the
                brand page for fit advice.
              </div>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Measurements are a guide. If you're between sizes on Pre-order items, contact{" "}
              {product.brand} before ordering.
            </p>
          </div>
        </div>
      )}
    </MobileShell>
  );
}
