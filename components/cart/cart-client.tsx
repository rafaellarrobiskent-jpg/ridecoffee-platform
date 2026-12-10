"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, Minus, Plus, Store, Trash2 } from "lucide-react";
import {
  clearCartAction,
  placePickupOrderAction,
  removeCartItemAction,
  updateCartItemQuantityAction,
  type PlaceOrderState,
} from "@/lib/actions/cart";
import { calculateOrderTotalsCents, type PricingPromotion } from "@/lib/pricing";
import { formatCurrencyCents } from "@/lib/validators/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";

export type HydratedCartItem = {
  id: string;
  productName: string;
  sizeName: string | null;
  sugarLevel: string | null;
  iceLevel: string | null;
  addonNames: string[];
  quantity: number;
  unitTotalCents: number;
  lineTotalCents: number;
};

export type ActiveShopPromotion = PricingPromotion & {
  id: string;
  title: string;
  code: string;
};

const INITIAL_ORDER_STATE: PlaceOrderState = {};

export function CartClient({
  business,
  items,
  promotions,
}: {
  business: { id: string; name: string; slug: string; address: string };
  items: HydratedCartItem[];
  promotions: ActiveShopPromotion[];
}) {
  const router = useRouter();
  const [promoCode, setPromoCode] = useState("");
  const [mutating, startMutate] = useTransition();
  const [orderState, orderAction, placingOrder] = useActionState(
    placePickupOrderAction,
    INITIAL_ORDER_STATE
  );

  const matchedPromo = promotions.find(
    (p) => p.code.toUpperCase() === promoCode.trim().toUpperCase()
  );

  const totals = calculateOrderTotalsCents({
    lineTotalsCents: items.map((i) => i.lineTotalCents),
    promotion: matchedPromo ?? null,
  });

  function updateQty(itemId: string, nextQty: number) {
    startMutate(async () => {
      await updateCartItemQuantityAction(itemId, nextQty);
      router.refresh();
    });
  }

  function removeItem(itemId: string) {
    startMutate(async () => {
      await removeCartItemAction(itemId);
      router.refresh();
    });
  }

  function clearAll() {
    startMutate(async () => {
      await clearCartAction();
      router.refresh();
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted">Ordering pickup from</p>
                <Link
                  href={`/shops/${business.slug}`}
                  className="font-display text-lg font-bold text-foreground hover:text-accent"
                >
                  {business.name}
                </Link>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAll}
              disabled={mutating || placingOrder}
            >
              Clear cart
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="divide-y divide-border-warm p-0">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <h2 className="font-semibold text-foreground">{item.productName}</h2>
                  <p className="text-xs text-muted">
                    {[
                      item.sizeName ? `Size: ${item.sizeName}` : null,
                      item.sugarLevel ? `Sugar: ${item.sugarLevel}` : null,
                      item.iceLevel ? `Ice: ${item.iceLevel}` : null,
                    ]
                      .filter(Boolean)
                      .join(" • ") || "Standard preparation"}
                  </p>
                  {item.addonNames.length > 0 ? (
                    <p className="text-xs text-accent">
                      Add-ons: {item.addonNames.join(", ")}
                    </p>
                  ) : null}
                  <p className="font-mono text-xs text-muted">
                    {formatCurrencyCents(item.unitTotalCents)} each
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, item.quantity - 1)}
                      disabled={mutating}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-warm bg-background hover:bg-surface-muted cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center font-mono text-sm font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, item.quantity + 1)}
                      disabled={mutating}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-warm bg-background hover:bg-surface-muted cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <span className="min-w-[84px] text-right font-mono text-sm font-bold text-foreground">
                    {formatCurrencyCents(item.lineTotalCents)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={mutating}
                    className="rounded-lg p-1.5 text-muted hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
                    aria-label={`Remove ${item.productName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Checkout Panel */}
      <div>
        <Card className="sticky top-24">
          <CardContent className="space-y-5 p-6">
            <h2 className="font-display text-xl font-bold text-foreground">
              Pickup Summary
            </h2>

            <div className="rounded-2xl border border-matcha/30 bg-matcha-soft/60 p-3.5 text-xs leading-relaxed text-foreground">
              <div className="flex items-center gap-2 font-semibold text-matcha">
                <Banknote className="h-4 w-4" />
                Cash on Delivery (COD) or Store Pickup
              </div>
              <p className="mt-1 text-muted">
                Pay cash upon delivery (COD) or pick up your order directly at{" "}
                <strong>{business.name}</strong>
                {business.address ? ` (${business.address})` : ""}.
              </p>
            </div>

            <form action={orderAction} className="space-y-4">
              <input type="hidden" name="businessId" value={business.id} />

              <div className="space-y-1.5">
                <label
                  htmlFor="promotionCode"
                  className="text-xs font-semibold text-foreground"
                >
                  Shop Promotion Code (optional)
                </label>
                <Input
                  id="promotionCode"
                  name="promotionCode"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Enter shop promo code"
                />
                {matchedPromo ? (
                  <p className="text-xs text-matcha">
                    Preview discount applied: {matchedPromo.title}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="customerNote"
                  className="text-xs font-semibold text-foreground"
                >
                  Pickup Note for Barista (optional)
                </label>
                <Textarea
                  id="customerNote"
                  name="customerNote"
                  maxLength={400}
                  placeholder="e.g., Less foam, calling name Alex..."
                />
              </div>

              <div className="space-y-2 border-t border-border-warm pt-4 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span className="font-mono">
                    {formatCurrencyCents(totals.subtotalCents)}
                  </span>
                </div>
                {totals.discountCents > 0 ? (
                  <div className="flex justify-between text-matcha">
                    <span>Promotion discount</span>
                    <span className="font-mono">
                      -{formatCurrencyCents(totals.discountCents)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-border-warm pt-2 text-base font-bold text-foreground">
                  <span>Total (Cash on Pickup)</span>
                  <span className="font-mono text-accent">
                    {formatCurrencyCents(totals.totalCents)}
                  </span>
                </div>
              </div>

              {orderState.error ? (
                <div className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
                  {orderState.error}
                </div>
              ) : null}

              <Button
                type="submit"
                size="lg"
                disabled={placingOrder || mutating}
                className="w-full"
              >
                {placingOrder ? "Placing Pickup Order..." : "Place Pickup Order"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
