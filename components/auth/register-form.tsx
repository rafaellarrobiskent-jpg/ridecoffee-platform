"use client";

import { useActionState } from "react";
import { registerAction, type AuthFormState } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";

const INITIAL_STATE: AuthFormState = {};

export function RegisterForm({ nextPath }: { nextPath: string }) {
  const [state, action, pending] = useActionState(registerAction, INITIAL_STATE);

  return (
    <div className="space-y-6">
      <GoogleSignInButton nextPath={nextPath} />

      <div className="relative flex items-center py-1">
        <div className="grow border-t border-border-warm" />
        <span className="mx-3 shrink text-xs uppercase tracking-wider text-muted">
          Or register with email
        </span>
        <div className="grow border-t border-border-warm" />
      </div>

      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={nextPath} />

        <div className="space-y-1.5">
          <label htmlFor="fullName" className="text-xs font-semibold text-foreground">
            Full name
          </label>
          <Input
            id="fullName"
            name="fullName"
            type="text"
            required
            autoComplete="name"
            placeholder="Alex Santos"
          />
        </div>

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
          <label htmlFor="password" className="text-xs font-semibold text-foreground">
            Password
          </label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="At least 8 characters"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="confirmPassword"
            className="text-xs font-semibold text-foreground"
          >
            Confirm password
          </label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Repeat your password"
          />
        </div>

        {state.error ? (
          <div className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
            {state.error}
          </div>
        ) : null}

        {state.success ? (
          <div className="rounded-xl border border-matcha/30 bg-matcha-soft px-3.5 py-3 text-xs leading-relaxed text-matcha">
            {state.success}
          </div>
        ) : null}

        <Button type="submit" disabled={pending} className="w-full" size="lg">
          {pending ? "Creating account..." : "Create RideCoffee Account"}
        </Button>
      </form>
    </div>
  );
}
