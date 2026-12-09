export type PricingPromotion = {
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_cents: number;
};

export function calculateDrinkUnitPriceCents(params: {
  basePriceCents: number;
  sizeDeltaCents?: number;
  addonPriceCents?: number[];
}): number {
  const base = Math.max(0, Math.round(params.basePriceCents));
  const sizeDelta = Math.round(params.sizeDeltaCents ?? 0);
  const addonsSum = (params.addonPriceCents ?? []).reduce(
    (sum, price) => sum + Math.max(0, Math.round(price)),
    0
  );
  return Math.max(0, base + sizeDelta + addonsSum);
}

export function calculateLineTotalCents(unitPriceCents: number, quantity: number): number {
  const safeQty = Math.max(1, Math.round(quantity));
  return Math.max(0, Math.round(unitPriceCents)) * safeQty;
}

export function calculateOrderTotalsCents(params: {
  lineTotalsCents: number[];
  promotion?: PricingPromotion | null;
}): {
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
} {
  const subtotalCents = params.lineTotalsCents.reduce(
    (sum, line) => sum + Math.max(0, Math.round(line)),
    0
  );

  let discountCents = 0;
  const promo = params.promotion;
  if (promo && subtotalCents >= Math.max(0, promo.min_order_cents)) {
    if (promo.discount_type === "percentage") {
      const pct = Math.min(100, Math.max(0, promo.discount_value));
      discountCents = Math.round((subtotalCents * pct) / 100);
    } else {
      discountCents = Math.max(0, Math.round(promo.discount_value));
    }
    discountCents = Math.min(subtotalCents, discountCents);
  }

  return {
    subtotalCents,
    discountCents,
    totalCents: Math.max(0, subtotalCents - discountCents),
  };
}
