import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(6).max(24),
});

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId, claims } = context;
    const profileQuery = await supabase
      .from("profiles")
      .select("id, email, full_name, phone, created_at")
      .eq("id", userId)
      .maybeSingle();

    const { data: existingProfile, error } = profileQuery;

    if (error) throw new Error(error.message);

    let data = existingProfile;
    if (!data) {
      const seed = {
        id: userId,
        email: claims?.email ?? null,
        full_name: (claims?.user_metadata as { full_name?: string } | undefined)?.full_name ?? null,
        phone: (claims?.user_metadata as { phone?: string } | undefined)?.phone ?? null,
      };
      const { error: insertError } = await supabase.from("profiles").insert(seed);
      if (insertError) throw new Error(insertError.message);
      data = { ...seed, created_at: new Date().toISOString() };
    }

    return { profile: data };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileSchema.parse(input))
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: userId, full_name: data.full_name, phone: data.phone }, { onConflict: "id" });

    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const { error: profileError } = await supabase.from("profiles").delete().eq("id", userId);
    if (profileError) throw new Error(profileError.message);

    const { error: deleteError } = await supabase.auth.admin.deleteUser(userId);
    if (deleteError) throw new Error(deleteError.message);

    return { ok: true };
  });
