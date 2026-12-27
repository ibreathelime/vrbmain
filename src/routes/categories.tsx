import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ProductCard } from "@/components/ProductCard";
import { categories, products, productsByCategory } from "@/lib/data";

export const Route = createFileRoute("/categories")({
  head: () => ({
    meta: [
      { title: "Categories — Vrbania" },
      { name: "description", content: "Browse categories, brands, and limited editions." },
    ],
  }),
  component: CategoriesPage,
});

const CARD_W = "w-44";

function CategoriesPage() {
  const limited = products.filter((p) => p.availability === "made_to_order");
  return (
    <MobileShell>
      <section>
        <SectionHeader title="Limited Edition" />
        <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-pl-5 px-5 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {limited.map((p) => (
            <div key={p.id} className={`${CARD_W} shrink-0 snap-start`}>
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <SectionHeader title="Brands" href="/brands" />
        <div className="px-5">
          <Link
            to="/brands"
            className="block rounded-2xl bg-surface px-5 py-4 text-sm font-medium text-foreground press"
          >
            Browse all verified brands alphabetically →
          </Link>
        </div>
      </section>

      {categories.map((c) => {
        const items = productsByCategory(c.slug);
        if (items.length === 0) return null;
        return (
          <section key={c.slug} className="mt-8">
            <SectionHeader title={c.name} href="/search" search={{ category: c.slug }} />
            <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-pl-5 px-5 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {items.map((p) => (
                <div key={p.id} className={`${CARD_W} shrink-0 snap-start`}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </MobileShell>
  );
}

function SectionHeader({
  title,
  href = "/search",
  search,
}: {
  title: string;
  href?: "/search" | "/brands";
  search?: { category?: string };
}) {
  return (
    <div className="mb-4 flex items-end justify-between px-5">
      <h2 className="text-sm font-bold tracking-tight text-[color:var(--color-heading)]">
        {title}
      </h2>
      <Link to={href} search={search} className="text-xs font-medium text-primary underline">
        See All
      </Link>
    </div>
  );
}
