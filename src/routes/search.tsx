import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ProductCard } from "@/components/ProductCard";
import { products, brands, categories } from "@/lib/data";
import {
  Search as SearchIcon,
  ArrowLeft,
  SlidersHorizontal,
  ArrowUpDown,
  Check,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export const Route = createFileRoute("/search")({
  validateSearch: (s: Record<string, unknown>) => ({
    category: typeof s.category === "string" ? s.category : "",
  }),
  head: () => ({
    meta: [
      { title: "Search — Vrbania" },
      { name: "description", content: "Search verified brands and products." },
    ],
  }),
  component: SearchPage,
});

type SortKey = "relevance" | "price-asc" | "price-desc" | "newest";
type AvailFilter = "all" | "ready_to_ship" | "made_to_order";

function SearchPage() {
  const search = Route.useSearch();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("relevance");
  const [avail, setAvail] = useState<AvailFilter>("all");
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>(search.category || "all");
  const [openSheet, setOpenSheet] = useState<"sort" | "filter" | null>(null);
  const [searchActive, setSearchActive] = useState(true);

  useEffect(() => {
    setCategoryFilter(search.category || "all");
    setSearchActive(false);
  }, [search.category]);

  const results = useMemo(() => {
    let list = products;
    if (q) {
      const needle = q.toLowerCase();
      list = list.filter((p) => (p.name + " " + p.brand).toLowerCase().includes(needle));
    }
    if (avail !== "all") list = list.filter((p) => p.availability === avail);
    if (brandFilter !== "all") list = list.filter((p) => p.brandSlug === brandFilter);
    if (categoryFilter !== "all") list = list.filter((p) => p.category === categoryFilter);
    if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [q, sort, avail, brandFilter, categoryFilter]);

  const showResults =
    q.length > 0 || avail !== "all" || brandFilter !== "all" || categoryFilter !== "all";

  return (
    <MobileShell showSearch={false}>
      <div className="px-5 pt-4">
        <div className="mb-4 flex items-center gap-3">
          <button onClick={() => history.back()} className="p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <div
            className={`flex flex-1 items-center gap-3 rounded-2xl border px-4 py-3 transition-all duration-200 ${searchActive ? "border-primary shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-primary)_12%,transparent)]" : "border-border bg-background"}`}
          >
            <SearchIcon
              className={`size-4 transition-transform duration-200 ${searchActive ? "scale-110 text-primary" : "text-muted-foreground"}`}
            />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => setSearchActive(true)}
              onBlur={() => setSearchActive(false)}
              placeholder="Search Products, Brands, Categories"
              className="w-full bg-transparent text-base focus:outline-none"
              style={{ fontSize: "16px" }}
              inputMode="search"
              autoCapitalize="none"
              autoCorrect="off"
            />
          </div>
        </div>

        {showResults && (
          <div className="mb-4 flex items-center gap-2">
            <button
              onClick={() => setOpenSheet("sort")}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold press"
            >
              <ArrowUpDown className="size-3.5" /> Sort
            </button>
            <button
              onClick={() => setOpenSheet("filter")}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold press"
            >
              <SlidersHorizontal className="size-3.5" /> Filter
              {(avail !== "all" || brandFilter !== "all") && (
                <span className="ml-1 size-2 rounded-full bg-primary" />
              )}
            </button>
            <span className="ml-auto text-xs text-muted-foreground">{results.length} results</span>
          </div>
        )}

        {!showResults && (
          <>
            <h2 className="mb-3 text-base font-bold">Brands</h2>
            <div className="no-scrollbar mb-6 flex gap-4 overflow-x-auto px-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {brands.map((b) => (
                <Link
                  key={b.slug}
                  to="/brands/$slug"
                  params={{ slug: b.slug }}
                  className="w-28 shrink-0 first:ml-0"
                >
                  <div className="aspect-square overflow-hidden rounded-2xl bg-black">
                    <img src={b.logo} alt={b.name} className="block size-full object-cover" />
                  </div>
                  <p className="mt-2 text-center text-xs font-bold">{b.name}</p>
                </Link>
              ))}
            </div>
          </>
        )}

        <h2 className="mb-3 text-base font-bold">{showResults ? "Results" : "Trending"}</h2>
        {results.length === 0 ? (
          <p className="rounded-2xl bg-surface p-6 text-center text-sm text-muted-foreground">
            No matches. Try a different keyword or clear filters.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {results.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>

      {openSheet && (
        <div className="fixed inset-0 z-50" onClick={() => setOpenSheet(null)}>
          <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" />
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-0 left-1/2 w-[min(100vw,32rem)] -translate-x-1/2 rounded-t-3xl bg-background p-5 pb-8 shadow-2xl"
          >
            <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-border" />
            {openSheet === "sort" ? (
              <>
                <h3 className="mb-3 text-base font-bold">Sort by</h3>
                {(
                  [
                    ["relevance", "Relevance"],
                    ["price-asc", "Price: Low to High"],
                    ["price-desc", "Price: High to Low"],
                    ["newest", "Newest"],
                  ] as const
                ).map(([k, l]) => (
                  <button
                    key={k}
                    onClick={() => {
                      setSort(k);
                      setOpenSheet(null);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm press hover:bg-surface"
                  >
                    {l}
                    {sort === k && <Check className="size-4 text-primary" />}
                  </button>
                ))}
              </>
            ) : (
              <>
                <h3 className="mb-3 text-base font-bold">Filter</h3>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Availability
                </p>
                <div className="mb-4 flex flex-wrap gap-2">
                  {(
                    [
                      ["all", "All"],
                      ["ready_to_ship", "Ready to ship"],
                      ["made_to_order", "Made to order"],
                    ] as const
                  ).map(([k, l]) => (
                    <button
                      key={k}
                      onClick={() => setAvail(k)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold press ${
                        avail === k
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-background"
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Category
                </p>
                <div className="mb-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => setCategoryFilter("all")}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold press ${
                      categoryFilter === "all"
                        ? "border-foreground bg-foreground text-background"
                        : "border-border"
                    }`}
                  >
                    All categories
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category.slug}
                      onClick={() => setCategoryFilter(category.slug)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold press ${
                        categoryFilter === category.slug
                          ? "border-foreground bg-foreground text-background"
                          : "border-border"
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Brand
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setBrandFilter("all")}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold press ${
                      brandFilter === "all"
                        ? "border-foreground bg-foreground text-background"
                        : "border-border"
                    }`}
                  >
                    All brands
                  </button>
                  {brands.map((b) => (
                    <button
                      key={b.slug}
                      onClick={() => setBrandFilter(b.slug)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold press ${
                        brandFilter === b.slug
                          ? "border-foreground bg-foreground text-background"
                          : "border-border"
                      }`}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setAvail("all");
                    setBrandFilter("all");
                    setCategoryFilter("all");
                    setOpenSheet(null);
                  }}
                  className="mt-5 block w-full rounded-full border border-border py-3 text-sm font-semibold press"
                >
                  Reset & close
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </MobileShell>
  );
}
