"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeRedirectPath } from "@/lib/validators/common";

export function GoogleSignInButton({ nextPath = "/" }: { nextPath?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const baseOrigin =
        process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
        window.location.origin;
      const safeNext = sanitizeRedirectPath(nextPath, "/");
      const redirectTo = `${baseOrigin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });

      if (oauthError) {
        setError(
          "Google Sign-In is currently unavailable until Google OAuth is configured in Supabase."
        );
        setLoading(false);
      }
    } catch {
      setError("Could not start Google Sign-In. Please use email and password.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading}
        className="flex h-10 w-full items-center justify-center gap-2.5 rounded-xl border border-border-warm bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-muted transition-colors disabled:opacity-60 cursor-pointer"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.03v3.14C3.04 21.14 7.18 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.03 14.01c-.25-.73-.39-1.51-.39-2.31s.14-1.58.39-2.31V6.25H1.03A11.97 11.97 0 0 0 0 11.7c0 1.94.46 3.77 1.03 5.45l4-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.18 0 3.04 2.86 1.03 7.05l4 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
          />
        </svg>
        {loading ? "Redirecting to Google..." : "Continue with Google"}
      </button>
      {error ? <p className="text-xs text-warning">{error}</p> : null}
    </div>
  );
}
