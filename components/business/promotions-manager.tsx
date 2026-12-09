"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Tag } from "lucide-react";
import {
  createBusinessEventAction,
  createPromotionAction,
  toggleEventActiveAction,
  togglePromotionActiveAction,
  type OpsFormState,
} from "@/lib/actions/operations";
import { formatCurrencyCents } from "@/lib/validators/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";

export type PromotionRow = {
  id: string;
  title: string;
  description: string;
  code: string | null;
  discount_type: string;
  discount_value: number;
  min_order_cents: number;
  is_active: boolean;
};

export type BusinessEventRow = {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  starts_at: string;
  ends_at: string;
  requirement_type: string;
  requirement_value: number;
  is_active: boolean;
  rewardBorderName: string | null;
};

const INITIAL_STATE: OpsFormState = {};

export function PromotionsManager({
  businessId,
  promotions,
  events,
}: {
  businessId: string;
  promotions: PromotionRow[];
  events: BusinessEventRow[];
}) {
  const router = useRouter();
  const [promoState, promoAction, promoPending] = useActionState(
    createPromotionAction.bind(null, businessId),
    INITIAL_STATE
  );
  const [eventState, eventAction, eventPending] = useActionState(
    createBusinessEventAction.bind(null, businessId),
    INITIAL_STATE
  );
  const [pending, startTransition] = useTransition();

  function togglePromo(id: string, nextActive: boolean) {
    startTransition(async () => {
      await togglePromotionActiveAction(businessId, id, nextActive);
      router.refresh();
    });
  }

  function toggleEvent(id: string, nextActive: boolean) {
    startTransition(async () => {
      await toggleEventActiveAction(businessId, id, nextActive);
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Promotion */}
        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
              <Tag className="h-4 w-4" />
              Create Promotion
            </div>
            <form action={promoAction} className="space-y-3">
              <Input name="title" required placeholder="Promotion title (e.g., Morning Ride 15% Off)" />
              <Textarea name="description" placeholder="Short description for customers..." />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input name="code" placeholder="Promo code (e.g., RIDE15)" />
                <Select name="discountType" defaultValue="percentage">
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (PHP)</option>
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  name="discountValue"
                  type="number"
                  min="1"
                  required
                  placeholder="Discount value"
                />
                <Input
                  name="minOrderPesos"
                  type="number"
                  min="0"
                  defaultValue="0"
                  placeholder="Minimum order (PHP)"
                />
              </div>
              {promoState.error ? (
                <p className="text-xs text-danger">{promoState.error}</p>
              ) : null}
              {promoState.success ? (
                <p className="text-xs text-matcha">{promoState.success}</p>
              ) : null}
              <Button type="submit" disabled={promoPending}>
                {promoPending ? "Creating..." : "Create Promotion"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Create Event with Collectible Border */}
        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
              <Sparkles className="h-4 w-4" />
              Create Event &amp; Profile Border Reward
            </div>
            <form action={eventAction} className="space-y-3">
              <Input name="name" required placeholder="Event name (e.g., Matcha Week)" />
              <Textarea name="description" placeholder="Event details & participation rules..." />
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Event banner image (optional)
                </label>
                <input
                  name="image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="block w-full text-xs text-muted file:mr-3 file:rounded-xl file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:text-xs file:font-semibold file:text-accent"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Start date</label>
                  <Input name="startsAt" type="datetime-local" required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">End date</label>
                  <Input name="endsAt" type="datetime-local" required />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Select name="requirementType" defaultValue="completed_orders">
                  <option value="completed_orders">Completed Orders</option>
                  <option value="visit_order">First Pickup Visit</option>
                  <option value="spend_amount">Total Spend (PHP)</option>
                </Select>
                <Input
                  name="requirementValue"
                  type="number"
                  min="1"
                  defaultValue="1"
                  required
                  placeholder="Target count or PHP"
                />
              </div>
              <div className="grid gap-3 rounded-2xl border border-border-warm bg-background p-3.5 sm:grid-cols-2">
                <Input
                  name="borderName"
                  placeholder="Reward Border Name (optional)"
                />
                <Select name="borderVariant" defaultValue="gold">
                  <option value="gold">Golden Crema Ring</option>
                  <option value="matcha">Matcha Reserve Ring</option>
                  <option value="obsidian">Espresso Obsidian Ring</option>
                  <option value="starter">Warm Roast Ring</option>
                </Select>
              </div>
              <Input
                name="borderDescription"
                placeholder="Reward border description (optional)"
              />
              {eventState.error ? (
                <p className="text-xs text-danger">{eventState.error}</p>
              ) : null}
              {eventState.success ? (
                <p className="text-xs text-matcha">{eventState.success}</p>
              ) : null}
              <Button type="submit" disabled={eventPending}>
                {eventPending ? "Creating Event..." : "Publish Business Event"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Existing Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 p-6">
            <h2 className="font-display text-lg font-bold text-foreground">
              Shop Promotions ({promotions.length})
            </h2>
            {promotions.length === 0 ? (
              <p className="text-sm text-muted">No promotions created yet.</p>
            ) : (
              <div className="space-y-2.5">
                {promotions.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-background p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {p.title}{" "}
                        {p.code ? (
                          <span className="ml-1 font-mono text-accent">({p.code})</span>
                        ) : null}
                      </p>
                      <p className="text-muted">
                        {p.discount_type === "percentage"
                          ? `${p.discount_value}% off`
                          : `${formatCurrencyCents(p.discount_value)} off`}
                        {p.min_order_cents > 0
                          ? ` • Min ${formatCurrencyCents(p.min_order_cents)}`
                          : ""}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => togglePromo(p.id, !p.is_active)}
                    >
                      {p.is_active ? "Pause" : "Activate"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-6">
            <h2 className="font-display text-lg font-bold text-foreground">
              Business Events ({events.length})
            </h2>
            {events.length === 0 ? (
              <p className="text-sm text-muted">No events created yet.</p>
            ) : (
              <div className="space-y-2.5">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-background p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{ev.name}</p>
                      <p className="text-muted">
                        Goal: {ev.requirement_value} ({ev.requirement_type.replaceAll("_", " ")})
                        {ev.rewardBorderName ? ` • Reward: ${ev.rewardBorderName}` : ""}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => toggleEvent(ev.id, !ev.is_active)}
                    >
                      {ev.is_active ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
