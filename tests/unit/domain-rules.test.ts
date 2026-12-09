import { describe, expect, it } from "vitest";
import {
  ALLOWED_ORDER_TRANSITIONS,
  DRINK_CATEGORIES,
  FOOD_CATEGORIES,
  GENERAL_CATEGORIES,
  ROLE_DEFAULT_PERMISSIONS,
  STARTER_BORDER_NAME,
  STARTER_BORDER_SLUG,
} from "@/lib/types/domain";
import { resolveBorderClass } from "@/components/ui/avatar-with-border";

describe("Role permissions, order transitions, and border rules", () => {
  it("defines distinct scoped permissions for manager, barista, and staff", () => {
    expect(ROLE_DEFAULT_PERMISSIONS.manager.can_manage_products).toBe(true);
    expect(ROLE_DEFAULT_PERMISSIONS.manager.can_manage_staff).toBe(true);
    expect(ROLE_DEFAULT_PERMISSIONS.manager.can_manage_settings).toBe(false);

    expect(ROLE_DEFAULT_PERMISSIONS.barista.can_manage_orders).toBe(true);
    expect(ROLE_DEFAULT_PERMISSIONS.barista.can_confirm_payments).toBe(true);
    expect(ROLE_DEFAULT_PERMISSIONS.barista.can_manage_inventory).toBe(true);
    expect(ROLE_DEFAULT_PERMISSIONS.barista.can_manage_staff).toBe(false);

    expect(ROLE_DEFAULT_PERMISSIONS.staff.can_manage_orders).toBe(true);
    expect(ROLE_DEFAULT_PERMISSIONS.staff.can_confirm_payments).toBe(false);
  });

  it("supports all 9 default drinks and food product categories", () => {
    expect(DRINK_CATEGORIES).toEqual([
      "Hot Coffee",
      "Iced Coffee",
      "Matcha",
      "Non-Coffee",
      "Frappe",
    ]);
    expect(FOOD_CATEGORIES).toEqual([
      "Pastries & Bakery",
      "Sandwiches",
      "Snacks",
      "Cakes & Desserts",
    ]);
    expect(GENERAL_CATEGORIES).toEqual([
      ...DRINK_CATEGORIES,
      ...FOOD_CATEGORIES,
    ]);
  });

  it("enforces strict terminal order states for completed and cancelled", () => {
    expect(ALLOWED_ORDER_TRANSITIONS.completed).toEqual([]);
    expect(ALLOWED_ORDER_TRANSITIONS.cancelled).toEqual([]);
    expect(ALLOWED_ORDER_TRANSITIONS.preparing).toContain("ready_for_pickup");
    expect(ALLOWED_ORDER_TRANSITIONS.preparing).toContain("cancelled");
  });

  it("maps RideCoffee Starter Border correctly", () => {
    expect(STARTER_BORDER_NAME).toBe("RideCoffee Starter Border");
    expect(STARTER_BORDER_SLUG).toBe("ridecoffee-starter-border");
    expect(resolveBorderClass(STARTER_BORDER_SLUG, null)).toBe("rc-border-starter");
  });
});
