import { Suspense } from "react";
import { requireBusinessAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  PromotionsManager,
  type BusinessEventRow,
  type PromotionRow,
} from "@/components/business/promotions-manager";

async function PromotionsPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  await requireBusinessAccess(businessId, "can_manage_promotions");
  const supabase = await createClient();

  const [{ data: promotions }, { data: rawEvents }] = await Promise.all([
    supabase
      .from("promotions")
      .select(
        "id, title, description, code, discount_type, discount_value, min_order_cents, is_active"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false }),
    supabase
      .from("events")
      .select(
        "id, name, description, image_url, starts_at, ends_at, requirement_type, requirement_value, is_active, reward_border:profile_borders(name)"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false }),
  ]);

  const events: BusinessEventRow[] = (rawEvents ?? []).map((ev) => {
    const border = Array.isArray(ev.reward_border)
      ? ev.reward_border[0]
      : ev.reward_border;
    return {
      id: ev.id,
      name: ev.name,
      description: ev.description,
      image_url: ev.image_url,
      starts_at: ev.starts_at,
      ends_at: ev.ends_at,
      requirement_type: ev.requirement_type,
      requirement_value: ev.requirement_value,
      is_active: ev.is_active,
      rewardBorderName: border?.name ?? null,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Promotions &amp; Events
        </h1>
        <p className="text-sm text-muted">
          Launch discount codes and coffee shop events with collectible customer profile
          borders.
        </p>
      </div>

      <PromotionsManager
        businessId={businessId}
        promotions={(promotions ?? []) as PromotionRow[]}
        events={events}
      />
    </div>
  );
}

export default function BusinessPromotionsPage(props: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />}
    >
      <PromotionsPageContent params={props.params} />
    </Suspense>
  );
}
