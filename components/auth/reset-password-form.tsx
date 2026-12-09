"use client";

import { useActionState } from "react";
import { resetPasswordAction, type AuthFormState } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const INITIAL_STATE: AuthFormState = {};

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(
    resetPasswordAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="password" className="text-xs font-semibold text-foreground">
          New password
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
          Confirm new password
        </label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Repeat your new password"
        />
      </div>

      {state.error ? (
        <div className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
          {state.error}
        </div>
      ) : null}

      <Button type="submit" disabled={pending} className="w-full" size="lg">
        {pending ? "Saving password..." : "Update password"}
      </Button>
    </form>
  );
}
