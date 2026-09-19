export const MARKETPLACE_SERVICE_RATE = 0.03;

export function calculateServiceFeeCents(subtotalCents: number) {
  return Math.round(subtotalCents * MARKETPLACE_SERVICE_RATE);
}

export function calculateBrandNetCents(subtotalCents: number) {
  return Math.max(0, subtotalCents - calculateServiceFeeCents(subtotalCents));
}

export function splitOrderByBrand(
  items: Array<{ brandSlug?: string; brand?: string; qty: number; unitPrice: number }>,
) {
  const map = new Map<
    string,
    { brandSlug: string; brand: string; subtotalCents: number; feeCents: number; netCents: number }
  >();

  for (const item of items) {
    const slug =
      item.brandSlug ??
      item.brand?.toLowerCase().replace(/[^a-z0-9]+/g, "-") ??
      "vrbania-originals";
    const label = item.brand ?? "Vrbania Originals";
    const subtotal = Math.round(item.unitPrice * item.qty);
    const current = map.get(slug) ?? {
      brandSlug: slug,
      brand: label,
      subtotalCents: 0,
      feeCents: 0,
      netCents: 0,
    };

    current.subtotalCents += subtotal;
    map.set(slug, current);
  }

  return Array.from(map.values()).map((entry) => {
    const feeCents = calculateServiceFeeCents(entry.subtotalCents);
    return {
      ...entry,
      feeCents,
      netCents: Math.max(0, entry.subtotalCents - feeCents),
    };
  });
}
