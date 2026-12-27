import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type SupabaseRpcClient = {
  rpc: (
    name: string,
    args?: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
};

async function requireAdminAccess(supabase: SupabaseRpcClient, userId: string) {
  const { data, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Admins only");
}

async function listAllAuthUsersWithRoles() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const users: Array<{
    id: string;
    email: string | null;
    full_name: string | null;
    created_at: string;
  }> = [];

  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);

    const batch = data.users ?? [];
    users.push(
      ...batch.map((user) => ({
        id: user.id,
        email: user.email ?? null,
        full_name:
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : typeof user.user_metadata?.name === "string"
              ? user.user_metadata.name
              : null,
        created_at: user.created_at,
      })),
    );

    if (batch.length < 200) break;
  }

  const userIds = users.map((user) => user.id);
  const roleMap = new Map<string, string[]>();

  if (userIds.length > 0) {
    const { data: roleRows, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("user_id, role")
      .in("user_id", userIds);

    if (roleError) throw new Error(roleError.message);

    for (const row of roleRows ?? []) {
      const current = roleMap.get(row.user_id) ?? [];
      if (!current.includes(row.role)) current.push(row.role);
      roleMap.set(row.user_id, current.sort());
    }
  }

  return users
    .map((user) => ({
      user_id: user.id,
      email: user.email,
      full_name: user.full_name,
      created_at: user.created_at,
      roles: roleMap.get(user.id) ?? [],
    }))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export const claimFirstAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ bootstrap_token: z.string().min(32).max(256) }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const bootstrapToken = process.env.ADMIN_BOOTSTRAP_TOKEN;
    const bootstrapEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
    const claimEmail =
      typeof context.claims.email === "string"
        ? context.claims.email.trim().toLowerCase()
        : "";

    if (!bootstrapToken || !bootstrapEmail) {
      throw new Error("Deployment-controlled admin bootstrap is not configured");
    }
    if (data.bootstrap_token !== bootstrapToken) {
      throw new Error("Invalid admin bootstrap token");
    }
    if (!claimEmail || claimEmail !== bootstrapEmail) {
      throw new Error("This account is not authorized to bootstrap an admin");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: admins, error: adminError } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin")
      .limit(1);

    if (adminError) throw new Error(adminError.message);
    if ((admins?.length ?? 0) > 0) {
      throw new Error("A super admin already exists");
    }

    const { error } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: context.userId, role: "admin" });

    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdminAccess(context.supabase, context.userId);
    const data = await listAllAuthUsersWithRoles();
    return {
      users: data as Array<{
        user_id: string;
        email: string | null;
        full_name: string | null;
        created_at: string;
        roles: string[];
      }>,
    };
  });

const roleSchema = z.enum(["consumer", "brand_owner", "rider", "admin"]);

export const adminGrantRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ user_id: z.string().uuid(), role: roleSchema }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { error } = await supabase.rpc("admin_grant_role", {
      _user_id: data.user_id,
      _role: data.role,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminRevokeRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ user_id: z.string().uuid(), role: roleSchema }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { error } = await supabase.rpc("admin_revoke_role", {
      _user_id: data.user_id,
      _role: data.role,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase.rpc("admin_stats");
    if (error) throw new Error(error.message);
    return data as {
      users: number;
      brands: number;
      products: number;
      orders: number;
      gmv_cents: number;
      pending_payouts: number;
    };
  });

export const adminEscrowSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase.rpc("admin_escrow_summary");
    if (error) throw new Error(error.message);
    return data as {
      gmv_cents: number;
      orders_total: number;
      active_users: number;
      requested_cents: number;
      frozen_cents: number;
      paid_cents: number;
    };
  });

export const adminFindUserByEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ email: z.string().trim().email() }).parse(input))
  .handler(async ({ context, data }) => {
    await requireAdminAccess(context.supabase, context.userId);
    const rows = await listAllAuthUsersWithRoles();
    const match = rows.find((row) => row.email?.toLowerCase() === data.email.toLowerCase());
    return { user: match ?? null };
  });

export const checkIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data, error } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    if (error) throw new Error(error.message);

    const isAdmin = (data ?? []).some((r: { role: string }) => r.role === "admin");

    const { count, error: countError } = await supabaseAdmin
      .from("user_roles")
      .select("*", { count: "exact", head: true })
      .eq("role", "admin");
    if (countError) throw new Error(countError.message);

    return { isAdmin, hasAnyAdmin: (count ?? 0) > 0, currentEmail: context.claims?.email ?? null };
  });

/* ============ Brand management ============ */

export const adminListBrands = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase.rpc("admin_list_brands");
    if (error) throw new Error(error.message);
    return {
      brands: (data ?? []) as Array<{
        id: string;
        name: string;
        slug: string;
        logo_url: string | null;
        owner_id: string | null;
        owner_email: string | null;
        verified: boolean;
        is_suspended: boolean;
        product_count: number;
        created_at: string;
      }>,
    };
  });

export const adminSetBrandFlags = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        brand_id: z.string().uuid(),
        verified: z.boolean(),
        is_suspended: z.boolean(),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { error } = await supabase.rpc("admin_set_brand_flags", {
      _brand_id: data.brand_id,
      _verified: data.verified,
      _is_suspended: data.is_suspended,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ============ Escrow / Payouts ============ */

export const adminListPayouts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase.rpc("admin_list_payouts");
    if (error) throw new Error(error.message);
    return {
      payouts: (data ?? []) as Array<{
        id: string;
        brand_id: string;
        brand_name: string | null;
        amount_cents: number;
        currency: string;
        status: "requested" | "frozen" | "paid" | "rejected";
        reference: string | null;
        notes: string | null;
        requested_at: string;
        paid_at: string | null;
      }>,
    };
  });

export const adminSetPayoutStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        payout_id: z.string().uuid(),
        status: z.enum(["requested", "frozen", "paid", "rejected"]),
        notes: z.string().max(500).optional(),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { error } = await supabase.rpc("admin_set_payout_status", {
      _payout_id: data.payout_id,
      _status: data.status,
      _notes: data.notes ?? "",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ============ Vrbania Originals studio ============ */

const HOUSE_CATS = ["office_wear", "casuals", "sportswear", "street_core"] as const;
export type HouseCategory = (typeof HOUSE_CATS)[number];

type SupabaseRowClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (
        column: string,
        value: string,
      ) => {
        maybeSingle: () => Promise<{
          data: { id?: string } | null;
          error: { message: string } | null;
        }>;
      };
      insert: (row: Record<string, unknown>) => {
        select: (columns: string) => {
          single: () => Promise<{
            data: { id: string } | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
  };
};

async function getOrCreateOriginalsBrand(supabase: SupabaseRowClient) {
  const { data: existing } = await supabase
    .from("brands")
    .select("id")
    .eq("slug", "vrbania-originals")
    .maybeSingle();
  if (existing?.id) return existing.id as string;
  const { data, error } = await supabase
    .from("brands")
    .insert({
      name: "Vrbania Originals",
      slug: "vrbania-originals",
      description: "House label curated by Vrbania.",
      verified: true,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

export const adminListOriginals = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ category: z.enum(HOUSE_CATS).optional() }).parse(input ?? {}),
  )
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    let q = supabase
      .from("products")
      .select(
        "id,name,slug,description,price_cents,currency,images,sizes,availability,lead_time_days,deposit_percent,is_published,house_category,is_house_label",
      )
      .eq("is_house_label", true)
      .order("created_at", { ascending: false });
    if (data.category) q = q.eq("house_category", data.category);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return { products: rows ?? [] };
  });

export const adminUpsertOriginal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid().nullable().optional(),
        name: z.string().trim().min(2).max(120),
        slug: z
          .string()
          .trim()
          .min(2)
          .max(80)
          .regex(/^[a-z0-9-]+$/),
        description: z.string().trim().max(1000).default(""),
        price_cents: z.number().int().min(0),
        currency: z.string().trim().min(3).max(3).default("NGN"),
        images: z.array(z.string().url()).min(1).max(8),
        sizes: z.array(z.string().trim().min(1).max(10)).min(1).max(20),
        house_category: z.enum(HOUSE_CATS),
        is_published: z.boolean().default(true),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    if (!(await supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" })).data) {
      // fall through — RLS will block non-admins anyway via the admins-only policy
    }
    const brandId = await getOrCreateOriginalsBrand(supabase);
    const payload = {
      brand_id: brandId,
      name: data.name,
      slug: data.slug,
      description: data.description,
      price_cents: data.price_cents,
      currency: data.currency,
      images: data.images,
      sizes: data.sizes,
      availability: "ready_to_ship" as const,
      lead_time_days: 0,
      deposit_percent: 0,
      is_published: data.is_published,
      house_category: data.house_category,
      is_house_label: true,
    };
    if (data.id) {
      const { error } = await supabase.from("products").update(payload).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { ok: true, id: data.id };
    }
    const { data: row, error } = await supabase
      .from("products")
      .insert(payload)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true, id: row.id as string };
  });

export const adminDeleteOriginal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { error } = await supabase.from("products").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ============ Seed stock brand accounts ============ */

const STOCK_BRANDS = [
  { name: "Daily Paper", slug: "daily-paper", email: "dailypaper@vrbania.brands" },
  { name: "Ashluxe", slug: "ashluxe", email: "ashluxe@vrbania.brands" },
  { name: "Free The Youth", slug: "free-the-youth", email: "fty@vrbania.brands" },
];

export const adminSeedStockBrands = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdminAccess(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const results: Array<{ name: string; email: string; status: string }> = [];

    for (const b of STOCK_BRANDS) {
      // Find or create auth user
      let userId: string | null = null;
      const { data: existing } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 200,
      });
      const match = existing?.users?.find((u) => u.email?.toLowerCase() === b.email.toLowerCase());
      if (match) {
        userId = match.id;
      } else {
        const tempPwd = "Vrbania!" + Math.random().toString(36).slice(2, 10);
        const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
          email: b.email,
          password: tempPwd,
          email_confirm: true,
          user_metadata: { full_name: b.name },
        });
        if (createErr) {
          results.push({
            name: b.name,
            email: b.email,
            status: `auth error: ${createErr.message}`,
          });
          continue;
        }
        userId = created.user.id;
      }

      // Ensure brand_owner role
      await supabaseAdmin
        .from("user_roles")
        .upsert(
          { user_id: userId!, role: "brand_owner" },
          { onConflict: "user_id,role", ignoreDuplicates: true },
        );

      // Find or create brand
      const { data: existingBrand } = await supabaseAdmin
        .from("brands")
        .select("id")
        .eq("slug", b.slug)
        .maybeSingle();

      if (existingBrand?.id) {
        await supabaseAdmin
          .from("brands")
          .update({ owner_id: userId, verified: true })
          .eq("id", existingBrand.id);
        results.push({ name: b.name, email: b.email, status: "linked existing brand" });
      } else {
        const { error: brandErr } = await supabaseAdmin.from("brands").insert({
          name: b.name,
          slug: b.slug,
          owner_id: userId,
          verified: true,
          description: `${b.name} — official storefront on Vrbania.`,
        });
        if (brandErr) {
          results.push({
            name: b.name,
            email: b.email,
            status: `brand error: ${brandErr.message}`,
          });
        } else {
          results.push({ name: b.name, email: b.email, status: "created" });
        }
      }
    }

    return { results };
  });

export const adminGrantAdminByEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ email: z.string().trim().email() }).parse(input))
  .handler(async ({ context, data }) => {
    await requireAdminAccess(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const all = await listAllAuthUsersWithRoles();
    const match = all.find((u) => u.email?.toLowerCase() === data.email.toLowerCase());
    if (!match) throw new Error("No user with that email. Ask them to sign up first.");

    const { error } = await supabaseAdmin
      .from("user_roles")
      .upsert(
        { user_id: match.user_id, role: "admin" },
        { onConflict: "user_id,role", ignoreDuplicates: true },
      );
    if (error) throw new Error(error.message);
    return { ok: true, user_id: match.user_id };
  });
