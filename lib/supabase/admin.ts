import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getPublicSupabaseEnv, getServerSupabaseSecretKey } from "@/lib/env";

/**
 * Server-only privileged client (`SUPABASE_SECRET_KEY`).
 * Never import in client code or expose outside verified server routes/scripts.
 */
export function createAdminClient() {
  const { url } = getPublicSupabaseEnv();
  const secretKey = getServerSupabaseSecretKey();

  return createSupabaseClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
