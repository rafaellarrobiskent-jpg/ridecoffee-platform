"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type AuthFormState } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";
import { ResendConfirmationForm } from "@/components/auth/resend-confirmation-form";

const INITIAL_STATE: AuthFormState = {};

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, action, pending] = useActionState(loginAction, INITIAL_STATE);

  return (
    <div className="space-y-6">
      <GoogleSignInButton nextPath={nextPath} />

      <div className="relative flex items-center py-1">
        <div className="grow border-t border-border-warm" />
        <span className="mx-3 shrink text-xs uppercase tracking-wider text-muted">
          Or continue with email
        </span>
        <div className="grow border-t border-border-warm" />
      </div>

      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={nextPath} />

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-semibold text-foreground">
            Email address
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-xs font-semibold text-foreground">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-accent hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
          />
        </div>

        {state.error ? (
          <div className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
            {state.error}
          </div>
        ) : null}

        <Button type="submit" disabled={pending} className="w-full" size="lg">
          {pending ? "Signing in..." : "Sign in to RideCoffee"}
        </Button>
      </form>

      {state.error?.toLowerCase().includes("not confirmed") ? (
        <div className="border-t border-border-warm pt-4">
          <p className="mb-2 text-xs font-medium text-muted">
            Resend confirmation email:
          </p>
          <ResendConfirmationForm />
        </div>
      ) : null}
    </div>
  );
}
