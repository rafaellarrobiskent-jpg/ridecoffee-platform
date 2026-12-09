import { describe, expect, it } from "vitest";
import {
  calculateDrinkUnitPriceCents,
  calculateLineTotalCents,
  calculateOrderTotalsCents,
} from "@/lib/pricing";

describe("Drink & order pricing calculations", () => {
  it("adds size delta and multiple add-ons accurately", () => {
    const unit = calculateDrinkUnitPriceCents({
      basePriceCents: 13500, // ₱135.00
      sizeDeltaCents: 2500, // +₱25.00 Large
      addonPriceCents: [2000, 1500], // Oat milk +₱20, Espresso shot +₱15
    });
    expect(unit).toBe(19500);
    expect(calculateLineTotalCents(unit, 2)).toBe(39000);
  });

  it("applies percentage promotions when minimum order is met", () => {
    const totals = calculateOrderTotalsCents({
      lineTotalsCents: [15000, 10000],
      promotion: {
        discount_type: "percentage",
        discount_value: 10,
        min_order_cents: 20000,
      },
    });
    expect(totals).toEqual({
      subtotalCents: 25000,
      discountCents: 2500,
      totalCents: 22500,
    });
  });

  it("skips promotion when below minimum order and caps fixed discount at subtotal", () => {
    const belowMin = calculateOrderTotalsCents({
      lineTotalsCents: [12000],
      promotion: {
        discount_type: "fixed",
        discount_value: 3000,
        min_order_cents: 20000,
      },
    });
    expect(belowMin).toEqual({
      subtotalCents: 12000,
      discountCents: 0,
      totalCents: 12000,
    });

    const capped = calculateOrderTotalsCents({
      lineTotalsCents: [12000],
      promotion: {
        discount_type: "fixed",
        discount_value: 50000,
        min_order_cents: 0,
      },
    });
    expect(capped).toEqual({
      subtotalCents: 12000,
      discountCents: 12000,
      totalCents: 0,
    });
  });
});
