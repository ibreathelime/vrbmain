import { Heart, ShoppingBag } from "@phosphor-icons/react";
import type { Product } from "@/lib/data";
import { getBrand } from "@/lib/data";
import { useCurrency } from "@/lib/currency-context";
import { useCart } from "@/lib/cart-context";
import { toast } from "sonner";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { VerifiedBadge } from "./VerifiedBadge";
import { ProductPage } from "@/routes/product.$id";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { notifyAppEngagement } from "@/lib/app-engagement";

const SAVED_KEY = "vrbania.saved.v1";

export function ProductCard({
  product,
  showHeart = true,
}: {
  product: Product;
  showHeart?: boolean;
}) {
  const { format: formatPrice } = useCurrency();
  const { addItem } = useCart();
  const brand = getBrand(product.brandSlug);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetOffset, setSheetOffset] = useState(0);
  const [saved, setSaved] = useState(false);
  const dragStartY = useRef<number | null>(null);

  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]") as string[];
      setSaved(ids.includes(product.id));
    } catch {
      setSaved(false);
    }
  }, [product.id]);

  useEffect(() => {
    if (!sheetOpen || typeof document === "undefined") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [sheetOpen]);

  const closeSheet = () => {
    setSheetOpen(false);
    setSheetOffset(0);
    dragStartY.current = null;
  };

  const commitAdd = (size: string) => {
    addItem({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      image: product.image,
      unitPrice: product.price,
      size,
      qty: 1,
      availability: product.availability,
      leadTimeDays: product.leadTimeDays,
      depositPercent: product.depositPercent,
    });
    toast.success(`Added ${size} to cart`);
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    commitAdd(product.sizes[0] ?? "OS");
  };

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const ids = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]") as string[];
      const next = saved ? ids.filter((id) => id !== product.id) : [...ids, product.id];
      localStorage.setItem(SAVED_KEY, JSON.stringify([...new Set(next)]));
      setSaved(!saved);
      notifyAppEngagement();
    } catch {
      toast.error("Couldn't save this item");
    }
  };

  return (
    <>
      <div className="block space-y-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="block w-full text-left"
          >
            <div className="aspect-square w-full overflow-hidden rounded-2xl bg-surface">
              <img
                src={product.image}
                alt={product.name}
                width={600}
                height={600}
                loading="lazy"
                className="block size-full object-cover"
              />
            </div>
          </button>
          {showHeart && (
            <button
              type="button"
              onClick={handleSave}
              aria-label={saved ? "Remove from saved items" : "Save item"}
              aria-pressed={saved}
              className="absolute right-2 top-2 inline-flex size-9 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm backdrop-blur-sm"
            >
              <Heart className="size-4" weight={saved ? "fill" : "regular"} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="min-w-0 flex-1 text-left"
          >
            <h3 className="line-clamp-2 min-h-[2.6rem] text-[13px] font-semibold uppercase tracking-tight text-[color:var(--color-heading)]">
              {product.name}
            </h3>
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[11px] text-muted-foreground underline-offset-2">
                {product.brand}
              </span>
              {brand?.verified && <VerifiedBadge size="xs" />}
            </div>
            <p className="mt-0.5 text-xs font-semibold text-[color:var(--color-price)]">
              {formatPrice(product.price)}
            </p>
            <div className="mt-1">
              <AvailabilityBadge
                availability={product.availability}
                leadTimeDays={product.leadTimeDays}
                compact
              />
            </div>
          </button>
          {showHeart && (
            <button
              onClick={handleAdd}
              aria-label="Add to cart"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-background text-foreground press hover:bg-foreground hover:text-background"
            >
              <ShoppingBag className="size-4" strokeWidth={2} />
            </button>
          )}
        </div>
      </div>

      {sheetOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-end justify-center bg-foreground/55 backdrop-blur-[2px]"
            onClick={closeSheet}
          >
            <div
              className="relative h-[92vh] w-full max-w-[430px] overflow-hidden rounded-t-[28px] border border-border bg-background shadow-[0_-24px_80px_rgba(15,23,42,0.25)]"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={(e) => {
                dragStartY.current = e.touches[0]?.clientY ?? null;
              }}
              onTouchMove={(e) => {
                if (dragStartY.current === null) return;
                const nextOffset = Math.max(0, (e.touches[0]?.clientY ?? 0) - dragStartY.current);
                setSheetOffset(nextOffset);
              }}
              onTouchEnd={() => {
                if (sheetOffset > 120) {
                  closeSheet();
                  return;
                }
                setSheetOffset(0);
                dragStartY.current = null;
              }}
              style={{
                transform: `translateY(${sheetOffset}px)`,
                transition: sheetOffset ? "none" : "transform 220ms ease",
              }}
            >
              <div className="absolute left-1/2 top-2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-border" />
              <ProductPage embedded onClose={closeSheet} productId={product.id} />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
