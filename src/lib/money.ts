/**
 * Vrbania money module — single source of truth for pricing, fees, VAT and splits.
 *
 * RULES (do not break these):
 *  1. Every amount in the system is an INTEGER of KOBO. Never floats, never naira.
 *  2. NGN is the settlement currency. USD/other currencies are DISPLAY ONLY.
 *  3. This file is imported by BOTH the client (for display) and the server
 *     (for the authoritative total). The server's number always wins.
 *
 * Replaces: src/lib/commerce.ts
 */

// ──────────────────────────────────────────────────────────────
// Config
// ──────────────────────────────────────────────────────────────

export const PLATFORM_CONFIG = {
  /** Vrbania's cut of each brand's merchandise subtotal, in basis points.
   *  1000 bps = 10%. Can be overridden per-brand via brands.commission_bps. */
  defaultCommissionBps: 1000,

  /** Flat buyer-side service fee in kobo. Covers the Paystack flat ₦100 and
   *  transfer fees on small baskets so you never sell at a loss. */
  serviceFeeFlatKobo: 30_000, // ₦300

  /** Percentage buyer-side service fee, in basis points, on top of the flat. */
  serviceFeeBps: 0,

  /**
   * VAT.
   * Nigeria's standard rate is 7.5%. Under the Nigeria Tax Act 2025 (in force
   * 1 Jan 2026), a company with turnover <= ₦100m and fixed assets <= ₦250m is
   * exempt from registering for, charging and remitting VAT.
   *
   * Leave `enabled: false` until Vrbania Ltd is actually VAT-registered.
   * Charging VAT you are not registered to collect is a liability, not revenue.
   *
   * When you do switch it on: Vrbania is not the seller of the clothes — the
   * brands are. What Vrbania supplies is a platform service. So VAT applies to
   * YOUR fees (commission + service fee), not to the full basket.
   */
  vat: {
    enabled: false,
    rateBps: 750, // 7.5%
    /** 'platform_fees' = VAT on commission + service fee only (correct for a marketplace)
     *  'full_basket'  = VAT on everything (only if Vrbania becomes merchant of record) */
    base: "platform_fees" as "platform_fees" | "full_basket",
  },

  /** Flat delivery fee in kobo. Replace with a real rate card later. */
  deliveryFlatKobo: 250_000, // ₦2,500

  /** Deposit percentage for made-to-order items, in basis points. */
  madeToOrderDepositBps: 5000, // 50%
} as const;

// ──────────────────────────────────────────────────────────────
// Paystack fee model (Nigeria, local cards)
// ──────────────────────────────────────────────────────────────

const PAYSTACK = {
  percentBps: 150, // 1.5%
  flatKobo: 10_000, // ₦100
  flatWaivedBelowKobo: 250_000, // ₦2,500
  feeCapKobo: 200_000, // ₦2,000
} as const;

/**
 * What Paystack will deduct from a local-card charge.
 * Used for margin forecasting and reconciliation — NOT added to the customer's
 * bill. Vrbania absorbs this out of commission.
 */
export function paystackFeeKobo(amountKobo: number): number {
  const pct = Math.round((amountKobo * PAYSTACK.percentBps) / 10_000);
  const flat = amountKobo < PAYSTACK.flatWaivedBelowKobo ? 0 : PAYSTACK.flatKobo;
  return Math.min(PAYSTACK.feeCapKobo, pct + flat);
}

/** Paystack's fee for paying a brand out via Transfer. */
export function paystackTransferFeeKobo(amountKobo: number): number {
  if (amountKobo <= 500_000) return 1_000; // ₦10
  if (amountKobo <= 5_000_000) return 2_500; // ₦25
  return 5_000; // ₦50
}

// ──────────────────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────────────────

export type PricedLine = {
  productId: string;
  brandId: string;
  brandName: string;
  qty: number;
  /** Unit price in kobo, read from the DB — never from the client. */
  unitPriceKobo: number;
  /** Per-brand override; falls back to PLATFORM_CONFIG.defaultCommissionBps. */
  commissionBps?: number;
  availability?: "ready_to_ship" | "made_to_order";
};

export type BrandShare = {
  brandId: string;
  brandName: string;
  /** Merchandise total for this brand before commission. */
  subtotalKobo: number;
  commissionBps: number;
  /** Vrbania's cut. */
  commissionKobo: number;
  /** What the brand is owed once the order is released from escrow. */
  netPayableKobo: number;
  /** Amount held back until the buyer confirms delivery, for made-to-order. */
  depositKobo: number;
};

export type OrderQuote = {
  /** Merchandise only, across all brands. */
  subtotalKobo: number;
  deliveryKobo: number;
  serviceFeeKobo: number;
  vatKobo: number;
  /** What the customer is charged. This is the ONLY number you send to Paystack. */
  totalKobo: number;

  /** Per-brand breakdown for the escrow ledger. */
  brands: BrandShare[];

  /** Vrbania's gross revenue on this order. */
  platformCommissionKobo: number;
  /** Estimated Paystack cost. */
  estimatedPaystackFeeKobo: number;
  /** Commission + service fee − Paystack fee − estimated transfer fees. */
  estimatedNetMarginKobo: number;
};

// ──────────────────────────────────────────────────────────────
// The one function that matters
// ──────────────────────────────────────────────────────────────

export function quoteOrder(
  lines: PricedLine[],
  opts?: { deliveryKobo?: number },
): OrderQuote {
  const cfg = PLATFORM_CONFIG;

  // 1. Group by brand and compute each brand's merchandise subtotal.
  const byBrand = new Map<string, BrandShare>();

  for (const line of lines) {
    if (!Number.isInteger(line.unitPriceKobo) || line.unitPriceKobo < 0) {
      throw new Error(`Invalid unitPriceKobo for product ${line.productId}`);
    }
    if (!Number.isInteger(line.qty) || line.qty < 1) {
      throw new Error(`Invalid qty for product ${line.productId}`);
    }

    const lineTotal = line.unitPriceKobo * line.qty;
    const bps = line.commissionBps ?? cfg.defaultCommissionBps;

    const existing = byBrand.get(line.brandId) ?? {
      brandId: line.brandId,
      brandName: line.brandName,
      subtotalKobo: 0,
      commissionBps: bps,
      commissionKobo: 0,
      netPayableKobo: 0,
      depositKobo: 0,
    };

    existing.subtotalKobo += lineTotal;
    if (line.availability === "made_to_order") {
      existing.depositKobo += Math.round(
        (lineTotal * cfg.madeToOrderDepositBps) / 10_000,
      );
    }
    byBrand.set(line.brandId, existing);
  }

  // 2. Commission per brand.
  for (const share of byBrand.values()) {
    share.commissionKobo = Math.round(
      (share.subtotalKobo * share.commissionBps) / 10_000,
    );
    share.netPayableKobo = share.subtotalKobo - share.commissionKobo;
  }

  const brands = Array.from(byBrand.values());
  const subtotalKobo = brands.reduce((s, b) => s + b.subtotalKobo, 0);
  const platformCommissionKobo = brands.reduce((s, b) => s + b.commissionKobo, 0);

  // 3. Buyer-side charges.
  const deliveryKobo = opts?.deliveryKobo ?? cfg.deliveryFlatKobo;
  const serviceFeeKobo =
    subtotalKobo === 0
      ? 0
      : cfg.serviceFeeFlatKobo +
        Math.round((subtotalKobo * cfg.serviceFeeBps) / 10_000);

  // 4. VAT — on platform fees only, unless you become merchant of record.
  let vatKobo = 0;
  if (cfg.vat.enabled) {
    const vatBase =
      cfg.vat.base === "full_basket"
        ? subtotalKobo + deliveryKobo + serviceFeeKobo
        : platformCommissionKobo + serviceFeeKobo;
    vatKobo = Math.round((vatBase * cfg.vat.rateBps) / 10_000);
  }

  const totalKobo = subtotalKobo + deliveryKobo + serviceFeeKobo + vatKobo;

  // 5. Margin forecast.
  const estimatedPaystackFeeKobo = paystackFeeKobo(totalKobo);
  const estimatedTransferFees = brands.reduce(
    (s, b) => s + paystackTransferFeeKobo(b.netPayableKobo),
    0,
  );
  const estimatedNetMarginKobo =
    platformCommissionKobo +
    serviceFeeKobo -
    estimatedPaystackFeeKobo -
    estimatedTransferFees;

  return {
    subtotalKobo,
    deliveryKobo,
    serviceFeeKobo,
    vatKobo,
    totalKobo,
    brands,
    platformCommissionKobo,
    estimatedPaystackFeeKobo,
    estimatedNetMarginKobo,
  };
}

// ──────────────────────────────────────────────────────────────
// Display helpers
// ──────────────────────────────────────────────────────────────

export function formatNaira(kobo: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(kobo / 100);
}

/**
 * Display-only conversion. Never use the result for a charge.
 * Feed `rate` from a stored FX rate, not a hardcoded constant.
 */
export function displayInCurrency(
  kobo: number,
  currency: "NGN" | "USD",
  ngnPerUsd: number,
): string {
  if (currency === "NGN") return formatNaira(kobo);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(kobo / 100 / ngnPerUsd);
}
