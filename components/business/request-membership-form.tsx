"use client";

import { useActionState } from "react";
import {
  requestStaffMembershipAction,
  type BusinessFormState,
} from "@/lib/actions/business";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const INITIAL_STATE: BusinessFormState = {};

export function RequestMembershipForm() {
  const [state, action, pending] = useActionState(
    requestStaffMembershipAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          name="shopSlug"
          required
          placeholder="Enter shop slug (from shop URL)"
          aria-label="Shop URL slug"
        />
        <Button type="submit" variant="outline" disabled={pending} className="shrink-0">
          {pending ? "Sending..." : "Request to Join"}
        </Button>
      </div>
      {state.error ? <p className="text-xs text-danger">{state.error}</p> : null}
      {state.success ? <p className="text-xs text-matcha">{state.success}</p> : null}
    </form>
  );
}
