import { Suspense } from "react";
import { requireBusinessAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  InventoryManager,
  type IngredientRow,
  type InventoryLogRow,
  type RecipeRow,
} from "@/components/business/inventory-manager";

async function InventoryPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  await requireBusinessAccess(businessId, "can_manage_inventory");
  const supabase = await createClient();

  const [
    { data: ingredients },
    { data: products },
    { data: sizes },
    { data: rawRecipes },
    { data: rawLogs },
  ] = await Promise.all([
    supabase
      .from("ingredients")
      .select("id, name, unit, current_quantity, low_stock_threshold")
      .eq("business_id", businessId)
      .order("name", { ascending: true }),
    supabase
      .from("products")
      .select("id, name")
      .eq("business_id", businessId)
      .eq("is_archived", false)
      .order("name", { ascending: true }),
    supabase
      .from("product_sizes")
      .select("id, product_id, name")
      .eq("business_id", businessId),
    supabase
      .from("product_recipes")
      .select(
        "id, quantity_required, product:products(name), size:product_sizes(name), ingredient:ingredients(name, unit)"
      )
      .eq("business_id", businessId),
    supabase
      .from("inventory_transactions")
      .select("id, delta_quantity, reason, note, created_at, ingredient:ingredients(name, unit)")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const recipes: RecipeRow[] = (rawRecipes ?? []).map((r) => {
    const prod = Array.isArray(r.product) ? r.product[0] : r.product;
    const size = Array.isArray(r.size) ? r.size[0] : r.size;
    const ing = Array.isArray(r.ingredient) ? r.ingredient[0] : r.ingredient;
    return {
      id: r.id,
      productName: prod?.name ?? "Product",
      sizeName: size?.name ?? null,
      ingredientName: ing?.name ?? "Ingredient",
      ingredientUnit: ing?.unit ?? "",
      quantity_required: Number(r.quantity_required),
    };
  });

  const logs: InventoryLogRow[] = (rawLogs ?? []).map((l) => {
    const ing = Array.isArray(l.ingredient) ? l.ingredient[0] : l.ingredient;
    return {
      id: l.id,
      ingredientName: ing?.name ?? "Ingredient",
      ingredientUnit: ing?.unit ?? "",
      delta_quantity: Number(l.delta_quantity),
      reason: l.reason,
      note: l.note,
      created_at: l.created_at,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Inventory &amp; Product Recipes
        </h1>
        <p className="text-sm text-muted">
          Track ingredient stock, configure recipes, and automatically reverse deductions
          when orders are cancelled.
        </p>
      </div>

      <InventoryManager
        businessId={businessId}
        ingredients={(ingredients ?? []) as IngredientRow[]}
        products={products ?? []}
        sizes={sizes ?? []}
        recipes={recipes}
        logs={logs}
      />
    </div>
  );
}

export default function BusinessInventoryPage(props: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />}
    >
      <InventoryPageContent params={props.params} />
    </Suspense>
  );
}
