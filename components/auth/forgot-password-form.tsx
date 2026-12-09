"use client";

import { useActionState } from "react";
import { forgotPasswordAction, type AuthFormState } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const INITIAL_STATE: AuthFormState = {};

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    forgotPasswordAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-4">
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
        {pending ? "Sending reset link..." : "Send password reset link"}
      </Button>
    </form>
  );
}
