import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { metric } from "@vercel/functions";
import { getCanonicalSiteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/validators/common";

const VALID_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

/**
 * Handles cross-device email confirmation & password recovery links (`token_hash` + `type`)
 * and gracefully redirects to `/auth/auth-error` on expired, invalid, or already-used links.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type");
  const code = searchParams.get("code");
  const errorDesc = searchParams.get("error_description") ?? searchParams.get("error");
  const next = sanitizeRedirectPath(searchParams.get("next"), "/");
  const canonicalOrigin = getCanonicalSiteUrl(origin);

  if (errorDesc) {
    metric("auth.confirm", 1, { outcome: "error" });
    return NextResponse.redirect(
      `${canonicalOrigin}/auth/auth-error?reason=link_error&message=${encodeURIComponent(
        errorDesc
      )}&next=${encodeURIComponent(next)}`
    );
  }

  const supabase = await createClient();

  if (tokenHash && typeParam && VALID_OTP_TYPES.has(typeParam as EmailOtpType)) {
    const type = typeParam as EmailOtpType;
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (!error) {
      await supabase.rpc("ensure_starter_border");
      metric("auth.confirm", 1, { outcome: "success" });
      const destination = type === "recovery" ? "/reset-password" : next;
      return NextResponse.redirect(`${canonicalOrigin}${destination}`);
    }

    metric("auth.confirm", 1, { outcome: "error" });
    const reason =
      error.message.toLowerCase().includes("expired") ||
      error.message.toLowerCase().includes("invalid")
        ? "expired_or_used"
        : "verification_failed";

    return NextResponse.redirect(
      `${canonicalOrigin}/auth/auth-error?reason=${reason}&message=${encodeURIComponent(
        error.message
      )}&next=${encodeURIComponent(next)}`
    );
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await supabase.rpc("ensure_starter_border");
      metric("auth.confirm", 1, { outcome: "success" });
      return NextResponse.redirect(`${canonicalOrigin}${next}`);
    }

    metric("auth.confirm", 1, { outcome: "error" });
    const lower = error.message.toLowerCase();
    const reason = lower.includes("code verifier")
      ? "cross_device_pkce"
      : "expired_or_used";

    return NextResponse.redirect(
      `${canonicalOrigin}/auth/auth-error?reason=${reason}&message=${encodeURIComponent(
        error.message
      )}&next=${encodeURIComponent(next)}`
    );
  }

  // If user is already signed in and revisited confirmation URL, avoid dead-end error
  const { data: claimsData } = await supabase.auth.getClaims();
  if (claimsData?.claims?.sub) {
    return NextResponse.redirect(`${canonicalOrigin}${next}`);
  }

  return NextResponse.redirect(
    `${canonicalOrigin}/auth/auth-error?reason=missing_token&next=${encodeURIComponent(next)}`
  );
}
