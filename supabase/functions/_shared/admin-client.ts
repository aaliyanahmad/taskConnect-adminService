// supabase/functions/_shared/admin-client.ts
//
// Service-role Supabase client. This client BYPASSES Row Level Security —
// it is what actually performs the privileged writes (approving KYC,
// moving wallet balances, etc.) after the caller has already been verified
// as an active admin via requireAdmin() in auth.ts.
//
// NEVER expose SUPABASE_SERVICE_ROLE_KEY to the browser. It only ever lives
// here, server-side, injected automatically by the Supabase platform as an
// environment variable — you do not need to set it yourself in most cases,
// but it must be present in `supabase secrets` for self-hosted setups.

import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";

let cachedAdminClient: SupabaseClient | null = null;

export function getAdminClient(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;

  const url = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.",
    );
  }

  cachedAdminClient = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  return cachedAdminClient;
}

/**
 * A client scoped to the *caller's* JWT (anon key + their Authorization
 * header). Used only to resolve "who is calling" via auth.getUser() — never
 * used to perform the actual privileged mutation, since it's still subject
 * to RLS.
 */
export function getCallerClient(authHeader: string): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!url || !anonKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variables.");
  }

  return createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
