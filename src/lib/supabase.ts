import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export const isConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

/**
 * One client per browser tab. The app has no server-side session or secret key:
 * Postgres row-level security decides what this user may do.
 */
export function supabase(): SupabaseClient {
  client ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { flowType: "pkce" } },
  );
  return client;
}

/** Returns the current user id, creating a guest account if there is none. */
export async function ensureUser(): Promise<string> {
  const { data } = await supabase().auth.getSession();
  if (data.session) return data.session.user.id;
  const created = await supabase().auth.signInAnonymously();
  if (created.error || !created.data.user) throw created.error ?? new Error("Could not start a guest session");
  return created.data.user.id;
}
