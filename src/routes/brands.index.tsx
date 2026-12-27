import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { brands as staticBrands } from "@/lib/data";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useMemo, useState } from "react";
import { ArrowLeft, LayoutGrid, List } from "lucide-react";
import { listPublicBrands } from "@/lib/brand.functions";

type BrandRow = { slug: string; name: string; logo: string | null; verified: boolean };

export const Route = createFileRoute("/brands/")({
  head: () => ({
    meta: [
      { title: "Brands — Vrbania" },
      { name: "description", content: "Browse all verified streetwear brands on Vrbania." },
    ],
  }),
  loader: async () => {
    try {
      const { brands } = await listPublicBrands();
      return { liveBrands: brands as BrandRow[] };
    } catch {
      return { liveBrands: [] as BrandRow[] };
    }
  },
  component: BrandsIndex,
});

function BrandsIndex() {
  const { liveBrands } = Route.useLoaderData();
  const [view, setView] = useState<"list" | "grid">("list");

  const sorted = useMemo(() => {
    const map = new Map<string, BrandRow>();
    for (const b of staticBrands) {
      map.set(b.slug, {
        slug: b.slug,
        name: b.name,
        logo: b.logo ?? null,
        verified: b.verified,
      });
    }
    // Live brands override / add on top of static seeds
    for (const b of liveBrands) {
      map.set(b.slug, b);
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [liveBrands]);

  const grouped = useMemo(() => {
    const map = new Map<string, BrandRow[]>();
    for (const b of sorted) {
      const letter = b.name[0].toUpperCase();
      if (!map.has(letter)) map.set(letter, []);
      map.get(letter)!.push(b);
    }
    return Array.from(map.entries());
  }, [sorted]);

  return (
    <MobileShell>
      <div className="px-5">
        <div className="static-header-box mb-4 flex items-center gap-3 rounded-2xl px-3 py-2.5 pt-[max(12px,env(safe-area-inset-top))]">
          <button onClick={() => history.back()} className="p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold tracking-tight text-[color:var(--color-heading)]">
              Brands
            </h1>
            <p className="text-[11px] text-muted-foreground">{sorted.length} verified brands</p>
          </div>
          <div className="inline-flex rounded-full border border-border p-0.5">
            <button
              onClick={() => setView("list")}
              aria-pressed={view === "list"}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold press ${
                view === "list" ? "bg-foreground text-background" : "text-muted-foreground"
              }`}
            >
              <List className="size-3.5" />
            </button>
            <button
              onClick={() => setView("grid")}
              aria-pressed={view === "grid"}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold press ${
                view === "grid" ? "bg-foreground text-background" : "text-muted-foreground"
              }`}
            >
              <LayoutGrid className="size-3.5" />
            </button>
          </div>
        </div>

        {view === "list" ? (
          <div className="space-y-6">
            {grouped.map(([letter, group]) => (
              <section key={letter}>
                <h2 className="mb-2 text-xs font-bold tracking-widest text-muted-foreground">
                  {letter}
                </h2>
                <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface">
                  {group.map((b) => (
                    <li key={b.slug}>
                      <Link
                        to="/brands/$slug"
                        params={{ slug: b.slug }}
                        className="flex items-center justify-between px-4 py-3.5 hover:bg-background press"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[color:var(--color-heading)]">
                            {b.name}
                          </span>
                          {b.verified && <VerifiedBadge size="xs" />}
                        </div>
                        <span className="text-xs text-muted-foreground">View →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {sorted.map((b) => (
              <Link
                key={b.slug}
                to="/brands/$slug"
                params={{ slug: b.slug }}
                className="group block press"
              >
                <div className="aspect-square w-full overflow-hidden rounded-2xl bg-black">
                  {b.logo ? (
                    <img src={b.logo} alt={b.name} className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-lg font-bold text-white/80">
                      {b.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-center gap-1">
                  <p className="truncate text-center text-[11px] font-semibold">{b.name}</p>
                  {b.verified && <VerifiedBadge size="xs" />}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </MobileShell>
  );
}
