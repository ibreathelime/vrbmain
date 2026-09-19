/**
 * Key handling for Vrbania edge functions.
 *
 * Supabase is retiring the legacy JWT `anon` / `service_role` keys in favour of
 * `sb_publishable_...` / `sb_secret_...`. The runtime injects the new ones as a
 * JSON dictionary keyed by name, and the legacy ones as plain strings.
 *
 * This reads the new keys when they exist and falls back to the legacy ones,
 * so the same code works before and after you flip over.
 */

import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";

export const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;

function fromDict(varName: string, legacyVarName: string): string {
  const dict = Deno.env.get(varName);
  if (dict) {
    try {
      const parsed = JSON.parse(dict) as Record<string, string>;
      const key = parsed["default"] ?? Object.values(parsed)[0];
      if (key) return key;
    } catch {
      // fall through to legacy
    }
  }
  const legacy = Deno.env.get(legacyVarName);
  if (!legacy) throw new Error(`Missing ${varName} and ${legacyVarName}`);
  return legacy;
}

/** Elevated. Bypasses RLS. Never send this to a browser. */
export function adminClient(): SupabaseClient {
  return createClient(
    SUPABASE_URL,
    fromDict("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"),
  );
}

/** Acts as the signed-in caller. RLS applies. */
export function userClient(authHeader: string): SupabaseClient {
  return createClient(
    SUPABASE_URL,
    fromDict("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"),
    { global: { headers: { Authorization: authHeader } } },
  );
}
