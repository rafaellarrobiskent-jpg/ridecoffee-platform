"use client";

import { useActionState } from "react";
import { createBusinessAction, type BusinessFormState } from "@/lib/actions/business";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const INITIAL_STATE: BusinessFormState = {};

export function CreateBusinessForm() {
  const [state, action, pending] = useActionState(
    createBusinessAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="name" className="text-xs font-semibold text-foreground">
          Coffee shop name *
        </label>
        <Input
          id="name"
          name="name"
          required
          placeholder="e.g., Roast & Ride Espresso Bar"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="tagline" className="text-xs font-semibold text-foreground">
          Short tagline
        </label>
        <Input
          id="tagline"
          name="tagline"
          placeholder="Single-origin pour overs & iced lattes"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="phone" className="text-xs font-semibold text-foreground">
            Phone number
          </label>
          <Input id="phone" name="phone" placeholder="+63 9XX XXX XXXX" />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="contactEmail"
            className="text-xs font-semibold text-foreground"
          >
            Business email
          </label>
          <Input
            id="contactEmail"
            name="contactEmail"
            type="email"
            placeholder="hello@yourshop.com"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="address" className="text-xs font-semibold text-foreground">
          Pickup counter address
        </label>
        <Input
          id="address"
          name="address"
          placeholder="Street address, neighborhood, city"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="description"
          className="text-xs font-semibold text-foreground"
        >
          About your coffee shop
        </label>
        <Textarea
          id="description"
          name="description"
          placeholder="Share your coffee craft, pickup notes, and specialties..."
        />
      </div>

      {state.error ? (
        <p className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2 text-xs text-danger">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Creating coffee shop..." : "Launch Coffee Shop Storefront"}
      </Button>
    </form>
  );
}
