"use client";

import { useActionState } from "react";
import { resendConfirmationAction, type AuthFormState } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const INITIAL_STATE: AuthFormState = {};

export function ResendConfirmationForm() {
  const [state, action, pending] = useActionState(
    resendConfirmationAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          name="email"
          required
          placeholder="you@example.com"
          aria-label="Email address"
        />
        <Button type="submit" variant="outline" disabled={pending} className="shrink-0">
          {pending ? "Sending..." : "Resend link"}
        </Button>
      </div>
      {state.error ? (
        <p className="text-xs text-danger">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="text-xs text-matcha">{state.success}</p>
      ) : null}
    </form>
  );
}
