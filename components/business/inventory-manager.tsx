"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import {
  addRecipeItemAction,
  adjustIngredientStockAction,
  createIngredientAction,
  deleteRecipeItemAction,
  type OpsFormState,
} from "@/lib/actions/operations";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";

export type IngredientRow = {
  id: string;
  name: string;
  unit: string;
  current_quantity: number;
  low_stock_threshold: number;
};

export type RecipeRow = {
  id: string;
  productName: string;
  sizeName: string | null;
  ingredientName: string;
  ingredientUnit: string;
  quantity_required: number;
};

export type InventoryLogRow = {
  id: string;
  ingredientName: string;
  ingredientUnit: string;
  delta_quantity: number;
  reason: string;
  note: string;
  created_at: string;
};

const INITIAL_STATE: OpsFormState = {};

export function InventoryManager({
  businessId,
  ingredients,
  products,
  sizes,
  recipes,
  logs,
}: {
  businessId: string;
  ingredients: IngredientRow[];
  products: { id: string; name: string }[];
  sizes: { id: string; product_id: string; name: string }[];
  recipes: RecipeRow[];
  logs: InventoryLogRow[];
}) {
  const router = useRouter();
  const [ingState, ingAction, ingPending] = useActionState(
    createIngredientAction.bind(null, businessId),
    INITIAL_STATE
  );
  const [recState, recAction, recPending] = useActionState(
    addRecipeItemAction.bind(null, businessId),
    INITIAL_STATE
  );

  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? "");
  const [adjustQty, setAdjustQty] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const [opError, setOpError] = useState<string | null>(null);

  const productSizes = sizes.filter((s) => s.product_id === selectedProductId);

  function handleStockDelta(ingredientId: string, sign: 1 | -1) {
    const val = Number(adjustQty[ingredientId] ?? 0);
    if (!Number.isFinite(val) || val <= 0) return;
    setOpError(null);
    startTransition(async () => {
      const res = await adjustIngredientStockAction(
        businessId,
        ingredientId,
        sign * val,
        sign > 0 ? "restock" : "manual_adjustment",
        sign > 0 ? "Manual restock" : "Manual stock deduction"
      );
      if (res.error) setOpError(res.error);
      else {
        setAdjustQty((prev) => ({ ...prev, [ingredientId]: "" }));
        router.refresh();
      }
    });
  }

  function handleDeleteRecipe(recipeId: string) {
    startTransition(async () => {
      await deleteRecipeItemAction(businessId, recipeId);
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="font-display text-lg font-bold text-foreground">
              Add Ingredient
            </h2>
            <form action={ingAction} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input name="name" required placeholder="Ingredient (e.g., Espresso Beans)" />
                <Input name="unit" required placeholder="Unit (e.g., g, ml, pcs)" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  name="currentQuantity"
                  type="number"
                  step="0.001"
                  min="0"
                  defaultValue="0"
                  placeholder="Initial quantity"
                />
                <Input
                  name="lowStockThreshold"
                  type="number"
                  step="0.001"
                  min="0"
                  defaultValue="10"
                  placeholder="Low stock threshold"
                />
              </div>
              {ingState.error ? (
                <p className="text-xs text-danger">{ingState.error}</p>
              ) : null}
              {ingState.success ? (
                <p className="text-xs text-matcha">{ingState.success}</p>
              ) : null}
              <Button type="submit" disabled={ingPending}>
                <Plus className="h-4 w-4" />
                {ingPending ? "Adding..." : "Add Ingredient"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="font-display text-lg font-bold text-foreground">
              Configure Product Recipe
            </h2>
            {products.length === 0 || ingredients.length === 0 ? (
              <p className="text-sm text-muted">
                Add at least one product and one ingredient first to map recipes.
              </p>
            ) : (
              <form action={recAction} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    name="productId"
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>

                  <Select name="sizeId" defaultValue="">
                    <option value="">All sizes (default recipe)</option>
                    {productSizes.map((s) => (
                      <option key={s.id} value={s.id}>
                        Size: {s.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Select name="ingredientId" required>
                    {ingredients.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.unit})
                      </option>
                    ))}
                  </Select>
                  <Input
                    name="quantityRequired"
                    type="number"
                    step="0.001"
                    min="0.001"
                    required
                    placeholder="Qty used per drink"
                  />
                </div>

                {recState.error ? (
                  <p className="text-xs text-danger">{recState.error}</p>
                ) : null}
                {recState.success ? (
                  <p className="text-xs text-matcha">{recState.success}</p>
                ) : null}

                <Button type="submit" disabled={recPending}>
                  {recPending ? "Saving..." : "Save Recipe Line"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Ingredients Stock Table */}
      <Card>
        <CardContent className="space-y-4 p-6">
          <h2 className="font-display text-lg font-bold text-foreground">
            Current Stock &amp; Adjustments
          </h2>
          {opError ? <p className="text-xs text-danger">{opError}</p> : null}

          {ingredients.length === 0 ? (
            <p className="text-sm text-muted">No ingredients recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {ingredients.map((ing) => {
                const isLow =
                  Number(ing.current_quantity) <= Number(ing.low_stock_threshold);
                return (
                  <div
                    key={ing.id}
                    className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                      isLow
                        ? "border-warning/40 bg-warning-soft/50"
                        : "border-border-warm bg-background"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {ing.name}
                        </span>
                        {isLow ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning">
                            <AlertTriangle className="h-3 w-3" />
                            Low stock
                          </span>
                        ) : null}
                      </div>
                      <p className="font-mono text-xs text-muted">
                        Available: <strong className="text-foreground">{ing.current_quantity}</strong>{" "}
                        {ing.unit} (alert ≤ {ing.low_stock_threshold} {ing.unit})
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        step="0.001"
                        min="0"
                        placeholder={`Qty (${ing.unit})`}
                        value={adjustQty[ing.id] ?? ""}
                        onChange={(e) =>
                          setAdjustQty((prev) => ({
                            ...prev,
                            [ing.id]: e.target.value,
                          }))
                        }
                        className="w-28"
                      />
                      <Button
                        size="sm"
                        disabled={pending}
                        onClick={() => handleStockDelta(ing.id, 1)}
                      >
                        + Restock
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={pending}
                        onClick={() => handleStockDelta(ing.id, -1)}
                      >
                        - Deduct
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mapped Recipes & Ledger */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 p-6">
            <h2 className="font-display text-lg font-bold text-foreground">
              Product Recipes ({recipes.length})
            </h2>
            {recipes.length === 0 ? (
              <p className="text-sm text-muted">No product recipes linked yet.</p>
            ) : (
              <div className="space-y-2">
                {recipes.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl border border-border-warm bg-background px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {r.productName} {r.sizeName ? `(${r.sizeName})` : ""}
                      </p>
                      <p className="text-muted">
                        Uses {r.quantity_required} {r.ingredientUnit} of{" "}
                        {r.ingredientName}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleDeleteRecipe(r.id)}
                      className="rounded-lg p-1.5 text-muted hover:text-danger cursor-pointer"
                      aria-label="Remove recipe item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-6">
            <h2 className="font-display text-lg font-bold text-foreground">
              Inventory Audit Log
            </h2>
            {logs.length === 0 ? (
              <p className="text-sm text-muted">No stock movements logged yet.</p>
            ) : (
              <div className="space-y-2">
                {logs.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between rounded-xl border border-border-warm bg-background px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {l.ingredientName}:{" "}
                        <span
                          className={
                            l.delta_quantity >= 0 ? "text-matcha" : "text-danger"
                          }
                        >
                          {l.delta_quantity >= 0 ? "+" : ""}
                          {l.delta_quantity} {l.ingredientUnit}
                        </span>
                      </p>
                      <p className="text-muted">
                        {l.reason.replaceAll("_", " ")} {l.note ? `• ${l.note}` : ""}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-muted">
                      {new Date(l.created_at).toLocaleDateString()}
                    </span>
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
