import { Suspense } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ResendConfirmationForm } from "@/components/auth/resend-confirmation-form";
import { sanitizeRedirectPath } from "@/lib/validators/common";

async function AuthErrorBody({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; message?: string; next?: string }>;
}) {
  const params = await searchParams;
  const reason = params.reason ?? "link_error";
  const next = sanitizeRedirectPath(params.next, "/");

  let heading = "We couldn't verify that link";
  let detail =
    "This verification link may have expired, been used already, or become invalid.";

  if (reason === "cross_device_pkce") {
    heading = "Opened on a different browser or device?";
    detail =
      "Your email may already be confirmed! Try signing in directly below with your email and password — you do not need to register again. If your account is still unconfirmed, resend a fresh link below.";
  } else if (reason === "expired_or_used") {
    heading = "This confirmation link is expired or already used";
    detail =
      "If you already verified your account earlier, simply sign in below without registering again. Otherwise, request a fresh link.";
  } else if (params.message) {
    detail = params.message;
  }

  return (
    <Card className="mx-auto max-w-lg">
      <CardContent className="space-y-6 p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-foreground">
              {heading}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{detail}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/login?next=${encodeURIComponent(next)}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Sign in to existing account
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/forgot-password"
            className="inline-flex h-10 items-center rounded-xl border border-border-warm bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-muted transition-colors"
          >
            Reset password
          </Link>
        </div>

        <div className="border-t border-border-warm pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
            Still need email confirmation?
          </p>
          <ResendConfirmationForm />
        </div>
      </CardContent>
    </Card>
  );
}

export default function AuthErrorPage(props: {
  searchParams: Promise<{ reason?: string; message?: string; next?: string }>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="mx-auto h-72 max-w-lg animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <AuthErrorBody searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
