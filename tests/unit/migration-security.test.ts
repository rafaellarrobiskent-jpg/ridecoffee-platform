import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATIONS_DIR = path.resolve(import.meta.dirname, "../../supabase/migrations");

function readAllMigrations(): string {
  const files = fs.readdirSync(MIGRATIONS_DIR).sort();
  return files
    .map((file) => fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8"))
    .join("\n");
}

describe("Database migrations security & policy invariants", () => {
  const sql = readAllMigrations();

  it("never uses deprecated auth.role() in RLS policies", () => {
    expect(sql).not.toMatch(/auth\.role\s*\(/i);
  });

  it("never seeds fake businesses, products, or orders", () => {
    const topLevelSql = sql.replace(/\$\$[\s\S]*?\$\$/g, "");
    expect(topLevelSql).not.toMatch(/insert\s+into\s+public\.businesses/i);
    expect(topLevelSql).not.toMatch(/insert\s+into\s+public\.products/i);
    expect(topLevelSql).not.toMatch(/insert\s+into\s+public\.orders/i);
    expect(topLevelSql).not.toMatch(/insert\s+into\s+public\.profiles/i);
  });

  it("seeds RideCoffee Starter Border and sets private verification-documents bucket", () => {
    expect(sql).toContain("RideCoffee Starter Border");
    expect(sql).toContain("ridecoffee-starter-border");
    expect(sql).toContain("'verification-documents', 'verification-documents', false");
  });

  it("enforces cash_on_pickup only and enables RLS on every core table", () => {
    expect(sql).toContain("check (payment_method = 'cash_on_pickup')");
    const requiredRlsTables = [
      "profiles",
      "profile_borders",
      "user_borders",
      "businesses",
      "business_ownership_transfers",
      "business_memberships",
      "staff_invitations",
      "product_categories",
      "products",
      "product_sizes",
      "product_addons",
      "product_addon_links",
      "product_customization_rules",
      "ingredients",
      "product_recipes",
      "inventory_transactions",
      "promotions",
      "events",
      "event_participations",
      "reward_grants",
      "carts",
      "cart_items",
      "orders",
      "order_items",
      "order_item_addons",
      "order_payments",
      "order_status_events",
    ];
    for (const table of requiredRlsTables) {
      expect(sql).toContain(`alter table public.${table} enable row level security;`);
    }
  });
});
