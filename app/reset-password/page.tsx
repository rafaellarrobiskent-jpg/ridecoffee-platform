import { Suspense } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { getVerifiedUser } from "@/lib/auth/session";
import { Card, CardContent } from "@/components/ui/card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

async function ResetPasswordBody() {
  const user = await getVerifiedUser();

  if (!user) {
    return (
      <Card className="mx-auto w-full max-w-md">
        <CardContent className="space-y-4 p-6 text-center sm:p-8">
          <h1 className="font-display text-xl font-bold text-foreground">
            Reset session expired
          </h1>
          <p className="text-sm text-muted">
            Open the password reset link from your email again, or request a fresh link.
          </p>
          <Link
            href="/forgot-password"
            className="inline-flex h-10 items-center rounded-xl bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Request new reset link
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardContent className="space-y-6 p-6 sm:p-8">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-matcha-soft text-matcha">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Choose a new password
          </h1>
          <p className="text-sm text-muted">
            Updating password for <span className="font-medium text-foreground">{user.email}</span>
          </p>
        </div>

        <ResetPasswordForm />
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-7xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="h-80 w-full max-w-md animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <ResetPasswordBody />
      </Suspense>
    </div>
  );
}
