import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ProductCard } from "@/components/ProductCard";
import { products, brands } from "@/lib/data";
import { useEffect, useMemo, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vrbania — Verified Fashion, Delivered" },
      {
        name: "description",
        content: "Discover verified brands and shop ready-to-ship and made-to-order fashion.",
      },
      { property: "og:title", content: "Vrbania" },
      { property: "og:description", content: "Verified fashion marketplace." },
    ],
  }),
  component: HomePage,
});

const CARD_W = "w-44"; // consistent card width across all horizontal rails
const RECENT_KEY = "vrbania.recently-viewed.v1";

function HomePage() {
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const ftyBrand = brands.find((b) => b.slug === "free-the-youth")!;
  const ftyArrivals = products.filter((p) => p.brandSlug === "free-the-youth");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      setRecentIds(parsed);
    } catch {
      setRecentIds([]);
    }
  }, []);

  const recent = useMemo(() => {
    const mapped = recentIds
      .map((id) => products.find((product) => product.id === id))
      .filter((value): value is (typeof products)[number] => Boolean(value));
    return mapped.length ? mapped : products.slice(0, 4);
  }, [recentIds]);

  return (
    <MobileShell>
      <section className="px-5">
        <h2 className="mb-3 text-lg font-bold tracking-tight">Featured Collection</h2>
        <Link
          to="/brands/$slug"
          params={{ slug: ftyBrand.slug }}
          className="block overflow-hidden rounded-2xl"
          style={{ background: "linear-gradient(135deg, #2a1058 0%, #4b1a8a 100%)" }}
        >
          <div className="flex gap-3 p-5">
            <div className="flex-1 text-white">
              <h3 className="font-display text-3xl font-extrabold leading-none text-white">
                40% OFF
              </h3>
              <p className="mt-2 text-sm font-bold tracking-wide">FREETHEYOUTH x VRBANIA</p>
              <p className="mt-2 text-xs leading-snug opacity-90">
                Shop our joint Collection with FTY and get 40% off all products from the collection
              </p>
              <span className="mt-4 inline-block rounded-full bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground">
                Shop Now
              </span>
            </div>
            <div className="w-32 shrink-0 overflow-hidden rounded-xl bg-white/10">
              <img
                src={ftyBrand.logo}
                alt={`${ftyBrand.name} campaign mark`}
                className="block size-full object-cover"
              />
            </div>
          </div>
        </Link>
      </section>

      <HorizontalRail title="Recently Viewed Items" items={recent} />
      <HorizontalRail title="Latest Arrivals from Free The Youth" items={ftyArrivals} />
    </MobileShell>
  );
}

function HorizontalRail({ title, items }: { title: string; items: typeof products }) {
  return (
    <section className="mt-8">
      <h2 className="mb-4 px-5 text-lg font-bold tracking-tight">{title}</h2>
      <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-pl-5 px-5 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {items.map((p) => (
          <div key={p.id} className={`${CARD_W} shrink-0 snap-start first:ml-0`}>
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
