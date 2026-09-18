import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/data";
import { getBrand } from "@/lib/data";
import { useCurrency } from "@/lib/currency-context";
import { useCart } from "@/lib/cart-context";
import { toast } from "sonner";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { VerifiedBadge } from "./VerifiedBadge";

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
  const navigate = useNavigate();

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

  return (
    <Link to="/product/$id" params={{ id: product.id }} className="block space-y-2">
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
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[13px] font-semibold uppercase tracking-tight text-[color:var(--color-heading)]">
            {product.name}
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                navigate({ to: "/brands/$slug", params: { slug: product.brandSlug } });
              }}
              className="truncate text-[11px] text-muted-foreground underline-offset-2 hover:underline"
            >
              {product.brand}
            </button>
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
        </div>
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
    </Link>
  );
}
