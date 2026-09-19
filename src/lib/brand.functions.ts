import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

// === Get current brand owned by user ===
export const getMyBrand = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("brands")
      .select("*")
      .eq("owner_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { brand: data };
  });

// === Register a brand (auto-verified) ===
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, dashes"),
  description: z.string().trim().max(500).optional().default(""),
  logo_url: z.string().url().optional().nullable(),
});

export const registerBrand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => registerSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const existing = await supabaseAdmin
      .from("brands")
      .select("id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (existing.error) throw new Error(existing.error.message);
    if (existing.data) throw new Error("You already have a brand");

    const { data: brand, error } = await supabaseAdmin
      .from("brands")
      .insert({
        owner_id: userId,
        name: data.name,
        slug: data.slug,
        description: data.description,
        logo_url: data.logo_url ?? null,
        verified: true,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    const { error: roleErr } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: userId, role: "brand_owner", brand_id: brand.id });
    if (roleErr && !roleErr.message.includes("duplicate")) {
      await supabaseAdmin.from("brands").delete().eq("id", brand.id);
      throw new Error(roleErr.message);
    }

    return { brand };
  });

// === Update brand profile / storefront settings ===
const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().default(""),
  logo_url: z.string().url().nullable().optional(),
  cover_url: z.string().url().nullable().optional(),
  instagram_url: z.string().url().nullable().optional(),
  website_url: z.string().url().nullable().optional(),
  shipping_policy: z.string().trim().max(2000).optional().default(""),
  return_policy: z.string().trim().max(2000).optional().default(""),
  size_chart_url: z.string().url().nullable().optional(),
});

export const updateBrandProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("brands")
      .update({
        name: data.name,
        description: data.description,
        logo_url: data.logo_url ?? null,
        cover_url: data.cover_url ?? null,
        instagram_url: data.instagram_url ?? null,
        website_url: data.website_url ?? null,
        shipping_policy: data.shipping_policy,
        return_policy: data.return_policy,
        size_chart_url: data.size_chart_url ?? null,
      })
      .eq("owner_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// === List my products ===
export const listMyProducts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: brand } = await supabase
      .from("brands")
      .select("id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!brand) return { products: [] };

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("brand_id", brand.id)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { products: data };
  });

// === Upsert (create or update) product ===
const productSchema = z.object({
  id: z.string().uuid().optional().nullable(),
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(2000).optional().default(""),
  price_cents: z.number().int().min(0).max(100000000),
  currency: z.string().length(3).default("USD"),
  images: z
    .array(z.string().url())
    .min(2, "Upload at least 2 product images showing different sides")
    .max(8),
  sizes: z.array(z.string().min(1).max(20)).min(1).max(20),
  availability: z.enum(["ready_to_ship", "made_to_order"]),
  lead_time_days: z.number().int().min(0).max(365),
  deposit_percent: z.number().int().min(0).max(100),
  is_published: z.boolean().default(true),
  size_chart_url: z.string().url().nullable().optional(),
});

export const upsertProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => productSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: brand } = await supabase
      .from("brands")
      .select("id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!brand) throw new Error("Register your brand first");

    const payload = {
      brand_id: brand.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      price_cents: data.price_cents,
      currency: data.currency,
      images: data.images,
      sizes: data.sizes,
      availability: data.availability,
      lead_time_days: data.lead_time_days,
      deposit_percent: data.deposit_percent,
      is_published: data.is_published,
      size_chart_url: data.size_chart_url ?? null,
    };

    if (data.id) {
      const { error } = await supabase.from("products").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from("products").insert(payload);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

// === Delete product ===
export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase.from("products").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// === Brand stats: earnings, pending payouts, order counts ===
export const getBrandStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: brand } = await supabase
      .from("brands")
      .select("id, currency:id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!brand) return null;

    const [{ data: items }, { data: payouts }, { count: productCount }] = await Promise.all([
      supabase
        .from("order_items")
        .select(
          "qty, unit_price_cents, deposit_cents, balance_cents, deposit_paid_at, balance_paid_at, delivery_status, created_at",
        )
        .eq("brand_id", brand.id),
      supabase.from("payouts").select("amount_cents, status").eq("brand_id", brand.id),
      supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("brand_id", brand.id),
    ]);

    const earned = (items ?? []).reduce((sum, it) => {
      const depo = it.deposit_paid_at ? it.deposit_cents : 0;
      const bal = it.balance_paid_at ? it.balance_cents : 0;
      // Items with no escrow (ready-to-ship paid in full) — qty*unit_price when balance_paid_at
      const full = !it.deposit_cents && it.balance_paid_at ? it.qty * it.unit_price_cents : 0;
      return sum + depo + bal + full;
    }, 0);

    const paidOut = (payouts ?? [])
      .filter((p) => p.status === "paid" || p.status === "approved")
      .reduce((s, p) => s + p.amount_cents, 0);
    const pendingPayout = (payouts ?? [])
      .filter((p) => p.status === "requested")
      .reduce((s, p) => s + p.amount_cents, 0);

    return {
      earned_cents: earned,
      paid_out_cents: paidOut,
      pending_payout_cents: pendingPayout,
      available_cents: Math.max(0, earned - paidOut - pendingPayout),
      order_items_count: items?.length ?? 0,
      open_items_count: (items ?? []).filter((i) => i.delivery_status !== "delivered").length,
      product_count: productCount ?? 0,
    };
  });

// === List orders containing brand's items ===
export const listBrandOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: brand } = await supabase
      .from("brands")
      .select("id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!brand) return { items: [] };

    const { data, error } = await supabase
      .from("order_items")
      .select(
        `
        id, order_id, product_name, product_image, size, qty, unit_price_cents,
        availability, lead_time_days, deposit_cents, balance_cents,
        deposit_paid_at, balance_paid_at, delivery_status, delivered_at, created_at,
        orders ( order_number, status, shipping_address, user_id, created_at )
      `,
      )
      .eq("brand_id", brand.id)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return { items: data };
  });

// === Update a brand item's delivery status ===
const itemStatusSchema = z.object({
  id: z.string().uuid(),
  delivery_status: z.enum(["awaiting_balance", "balance_paid", "with_rider", "delivered"]),
});
export const updateOrderItemStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => itemStatusSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Verify brand ownership of the item
    const { data: row } = await supabase
      .from("order_items")
      .select("brand_id")
      .eq("id", data.id)
      .maybeSingle();
    if (!row) throw new Error("Item not found");
    const { data: brand } = await supabase
      .from("brands")
      .select("id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!brand || brand.id !== row.brand_id) throw new Error("Not your item");

    const patch = {
      delivery_status: data.delivery_status,
      ...(data.delivery_status === "delivered" ? { delivered_at: new Date().toISOString() } : {}),
    };
    const { error } = await supabase.from("order_items").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// === Payout account ===
export const getPayoutAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: brand } = await supabase
      .from("brands")
      .select("id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!brand) return { account: null };
    const { data, error } = await supabase
      .from("payout_accounts")
      .select("*")
      .eq("brand_id", brand.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { account: data };
  });

const accountSchema = z.object({
  bank_name: z.string().trim().min(2).max(80),
  account_number: z
    .string()
    .trim()
    .min(6)
    .max(20)
    .regex(/^[0-9]+$/, "Digits only"),
  account_name: z.string().trim().min(2).max(120),
});
export const upsertPayoutAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => accountSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: brand } = await supabase
      .from("brands")
      .select("id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!brand) throw new Error("Register your brand first");
    const { error } = await supabase
      .from("payout_accounts")
      .upsert({ brand_id: brand.id, ...data }, { onConflict: "brand_id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// === Payouts ===
export const listPayouts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: brand } = await supabase
      .from("brands")
      .select("id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!brand) return { payouts: [] };
    const { data, error } = await supabase
      .from("payouts")
      .select("*")
      .eq("brand_id", brand.id)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { payouts: data };
  });

const requestPayoutSchema = z.object({
  amount_cents: z.number().int().min(100).max(1000000000),
  notes: z.string().trim().max(500).optional().default(""),
});
export const requestPayout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => requestPayoutSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: brand } = await supabase
      .from("brands")
      .select("id")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!brand) throw new Error("Register your brand first");

    const { data: acct } = await supabase
      .from("payout_accounts")
      .select("id")
      .eq("brand_id", brand.id)
      .maybeSingle();
    if (!acct) throw new Error("Add a payout account first");

    const { error } = await supabase.from("payouts").insert({
      brand_id: brand.id,
      amount_cents: data.amount_cents,
      currency: "NGN",
      status: "requested",
      notes: data.notes,
      requested_by: userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// === Public: list all live verified brands (for /brands index) ===
export const listPublicBrands = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("brands")
    .select("slug, name, logo_url, verified, is_suspended")
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Array<{
    slug: string;
    name: string;
    logo_url: string | null;
    verified: boolean;
    is_suspended: boolean;
  }>;
  const brands = rows
    .filter((b) => !b.is_suspended)
    .map((b) => ({
      slug: b.slug,
      name: b.name,
      logo: b.logo_url ?? null,
      verified: !!b.verified,
    }));
  return { brands };
});
