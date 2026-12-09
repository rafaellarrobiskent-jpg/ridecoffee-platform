import { Suspense } from "react";
import Link from "next/link";
import { Coffee } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { RegisterForm } from "@/components/auth/register-form";
import { sanitizeRedirectPath } from "@/lib/validators/common";

async function CustomerRegisterCard({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "/shops");

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardContent className="space-y-6 p-6 sm:p-8">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <Coffee className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Customer Sign Up
          </h1>
          <p className="text-sm text-muted">
            Create a customer account to order pickup coffee and collect borders.
          </p>
        </div>

        <RegisterForm nextPath={nextPath} lockedRole="customer" />

        <div className="space-y-2 text-center text-xs text-muted">
          <p>
            Already have an account?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className="font-semibold text-accent hover:underline"
            >
              Sign in
            </Link>
          </p>
          <p>
            Opening a coffee shop?{" "}
            <Link
              href="/register/owner"
              className="font-semibold text-matcha hover:underline"
            >
              Sign up as Business Owner
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function CustomerRegisterPage(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-7xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="h-[460px] w-full max-w-md animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <CustomerRegisterCard searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
