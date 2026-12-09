/**
 * Public Supabase configuration (safe for client and server components).
 * Supports modern `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`).
 */
export function getPublicSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  return { url, publishableKey };
}

/**
 * Returns true if Supabase public env vars are configured.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

/**
 * Server-only secret key (`sb_secret_...`). Never import this in client modules.
 */
export function getServerSupabaseSecretKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("SUPABASE_SECRET_KEY cannot be accessed in the browser.");
  }
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Missing SUPABASE_SECRET_KEY.");
  }
  return secretKey;
}

/**
 * Resolves the canonical public origin for email confirmation, password reset,
 * and OAuth redirects. Prefers `NEXT_PUBLIC_SITE_URL`, then Vercel production host
 * (`VERCEL_PROJECT_PRODUCTION_URL`), and never defaults to preview deployment URLs.
 */
export function getCanonicalSiteUrl(requestOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/\/+$/, "")}`;
  }

  if (requestOrigin && !requestOrigin.includes("-git-")) {
    return requestOrigin.replace(/\/+$/, "");
  }

  return "http://localhost:3000";
}
