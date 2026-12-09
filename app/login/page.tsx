import { Suspense } from "react";
import Link from "next/link";
import { Coffee } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";
import { sanitizeRedirectPath } from "@/lib/validators/common";

async function LoginCard({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "/");

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardContent className="space-y-6 p-6 sm:p-8">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <Coffee className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Welcome back
          </h1>
          <p className="text-sm text-muted">
            Sign in to order pickup coffee, collect borders, or manage your shop.
          </p>
        </div>

        <LoginForm nextPath={nextPath} />

        <div className="space-y-1.5 text-center text-xs text-muted">
          <p>New to RideCoffee?</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register/customer"
              className="font-semibold text-accent hover:underline"
            >
              Sign up as Customer
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href="/register/owner"
              className="font-semibold text-matcha hover:underline"
            >
              Sign up as Business Owner
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LoginPage(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-7xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-2xl bg-surface-muted" />
        }
      >
        <LoginCard searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
