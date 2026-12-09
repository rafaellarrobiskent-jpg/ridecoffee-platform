"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseEnv } from "@/lib/env";

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

export function createClient() {
  if (browserClient) return browserClient;
  const { url, publishableKey } = getPublicSupabaseEnv();
  browserClient = createBrowserClient(url, publishableKey);
  return browserClient;
}
