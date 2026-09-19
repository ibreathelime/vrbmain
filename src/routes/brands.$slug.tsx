import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ProductCard } from "@/components/ProductCard";
import { getBrand, productsByBrand } from "@/lib/data";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/brands/$slug")({
  loader: ({ params }) => {
    const brand = getBrand(params.slug);
    if (!brand) throw notFound();
    return { brand, products: productsByBrand(params.slug) };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.brand.name ?? "Brand"} — Vrbania` },
      { name: "description", content: `Shop ${loaderData?.brand.name} on Vrbania.` },
      { property: "og:title", content: loaderData?.brand.name },
      {
        property: "og:description",
        content: `Discover new arrivals from ${loaderData?.brand.name} on Vrbania.`,
      },
    ],
    links: [{ rel: "canonical", href: `/brands/${loaderData?.brand.slug ?? ""}` }],
  }),
  notFoundComponent: () => (
    <MobileShell hideTabs>
      <div className="p-6 text-center text-sm text-muted-foreground">
        Brand not found.{" "}
        <Link to="/" className="underline">
          Back home
        </Link>
      </div>
    </MobileShell>
  ),
  errorComponent: ({ error }) => (
    <MobileShell hideTabs>
      <div className="p-6 text-center text-sm text-muted-foreground">{error.message}</div>
    </MobileShell>
  ),
  component: BrandPage,
});

function BrandPage() {
  const { brand, products } = Route.useLoaderData();
  return (
    <MobileShell showSearch={false}>
      <div className="pt-4">
        <div className="sticky top-0 z-30 mb-4 border-b border-border bg-background/95 px-5 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <button onClick={() => history.back()} className="p-1" aria-label="Back">
              <ArrowLeft className="size-6" strokeWidth={1.75} />
            </button>
            <div className="mx-auto flex min-w-0 items-center gap-3">
              <div className="size-8 overflow-hidden rounded-full bg-black">
                <img
                  src={brand.logo}
                  alt={`${brand.name} logo`}
                  className="size-full object-cover"
                />
              </div>
              <h1 className="truncate text-sm font-bold tracking-tight text-[color:var(--color-heading)] sm:text-base">
                {brand.name}
              </h1>
            </div>
            <div className="w-6" />
          </div>
        </div>

        <div className="px-5">
          <div className="aspect-[4/5] w-full overflow-hidden rounded-2xl bg-surface">
            <img src={brand.logo} alt={brand.name} className="size-full object-cover" />
          </div>

          <h2 className="mt-6 text-2xl font-bold uppercase text-primary">
            Shop our Latest Collection
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-foreground">
            Explore the newest pieces from {brand.name}, available to order directly through
            Vrbania.
          </p>

          <h3 className="mt-8 mb-4 text-lg font-bold">Latest Arrivals from {brand.name}</h3>
          <div className="grid grid-cols-2 gap-4">
            {products.map((p: import("@/lib/data").Product) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
