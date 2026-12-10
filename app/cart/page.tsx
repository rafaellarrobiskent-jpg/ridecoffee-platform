import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, ShoppingBag } from "lucide-react";
import { requireAuthIdentity } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { calculateDrinkUnitPriceCents, calculateLineTotalCents } from "@/lib/pricing";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CartClient,
  type ActiveShopPromotion,
  type HydratedCartItem,
} from "@/components/cart/cart-client";

async function CartPageContent() {
  const identity = await requireAuthIdentity("/cart");
  const supabase = await createClient();

  const { data: cart } = await supabase
    .from("carts")
    .select(
      "id, business_id, business:businesses(id, name, slug, address, status)"
    )
    .eq("user_id", identity.id)
    .maybeSingle();

  const business = Array.isArray(cart?.business) ? cart.business[0] : cart?.business;

  if (!cart || !cart.business_id || !business) {
    return (
      <EmptyState
        icon={<ShoppingBag className="h-6 w-6" />}
        title="Your pickup cart is empty"
        description="Explore registered coffee shops, customize your drink, and add items from one cafe at a time."
        action={
          <Link
            href="/shops"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Browse Coffee Shops
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  const [
    { data: rawItems },
    { data: addons },
    { data: promotions },
    { data: customerProfile },
  ] = await Promise.all([
    supabase
      .from("cart_items")
      .select(
        "id, quantity, sugar_level, ice_level, addon_ids, product:products(id, name, price_cents), size:product_sizes(id, name, price_delta_cents)"
      )
      .eq("cart_id", cart.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("product_addons")
      .select("id, name, price_cents")
      .eq("business_id", business.id),
    supabase
      .from("promotions")
      .select("id, title, code, discount_type, discount_value, min_order_cents")
      .eq("business_id", business.id)
      .eq("is_active", true)
      .not("code", "is", null),
    supabase
      .from("profiles")
      .select("location")
      .eq("id", identity.id)
      .maybeSingle(),
  ]);

  if (!rawItems || rawItems.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="h-6 w-6" />}
        title="Your pickup cart is empty"
        description="Browse coffee shop menus to start a fresh pickup order."
        action={
          <Link
            href="/shops"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Browse Coffee Shops
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  type AddonRow = { id: string; name: string; price_cents: number };
  const addonMap = new Map<string, AddonRow>(
    ((addons ?? []) as AddonRow[]).map((a) => [a.id, a])
  );

  const hydratedItems: HydratedCartItem[] = rawItems.map((item) => {
    const product = Array.isArray(item.product) ? item.product[0] : item.product;
    const size = Array.isArray(item.size) ? item.size[0] : item.size;
    const itemAddons = ((item.addon_ids ?? []) as string[])
      .map((id) => addonMap.get(id))
      .filter((a): a is AddonRow => Boolean(a));

    const unitTotalCents = calculateDrinkUnitPriceCents({
      basePriceCents: product?.price_cents ?? 0,
      sizeDeltaCents: size?.price_delta_cents ?? 0,
      addonPriceCents: itemAddons.map((a) => a.price_cents),
    });

    return {
      id: item.id,
      productName: product?.name ?? "Coffee item",
      sizeName: size?.name ?? null,
      sugarLevel: item.sugar_level,
      iceLevel: item.ice_level,
      addonNames: itemAddons.map((a) => a.name),
      quantity: item.quantity,
      unitTotalCents,
      lineTotalCents: calculateLineTotalCents(unitTotalCents, item.quantity),
    };
  });

  const activePromotions: ActiveShopPromotion[] = (promotions ?? [])
    .filter((p): p is typeof p & { code: string } => Boolean(p.code))
    .map((p) => ({
      id: p.id,
      title: p.title,
      code: p.code,
      discount_type: p.discount_type as "percentage" | "fixed",
      discount_value: p.discount_value,
      min_order_cents: p.min_order_cents,
    }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border-warm bg-surface px-4 py-3 text-xs">
        <span className="inline-flex items-center gap-2 text-muted">
          <MapPin className="h-4 w-4 shrink-0 text-accent" />
          {customerProfile?.location ? (
            <span>
              Your Location:{" "}
              <strong className="text-foreground">{customerProfile.location}</strong>
            </span>
          ) : (
            <span>
              No location set yet — add your City / Barangay so{" "}
              <strong className="text-foreground">{business.name}</strong> knows where
              you are from.
            </span>
          )}
        </span>
        <Link
          href="/profile"
          className="font-semibold text-accent hover:underline"
        >
          {customerProfile?.location ? "Edit location" : "Set location →"}
        </Link>
      </div>

      <CartClient
        business={business}
        items={hydratedItems}
        promotions={activePromotions}
      />
    </div>
  );
}

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Cash on Pickup
        </p>
        <h1 className="font-display text-3xl font-bold text-foreground">
          Your Pickup Cart
        </h1>
      </div>

      <Suspense
        fallback={<div className="h-80 animate-pulse rounded-2xl bg-surface-muted" />}
      >
        <CartPageContent />
      </Suspense>
    </div>
  );
}
