"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, Coffee, Pencil, Plus, Trash2 } from "lucide-react";
import {
  addProductSizeAction,
  archiveOrDeleteProductAction,
  createAddonAction,
  createCustomCategoryAction,
  deleteProductSizeAction,
  saveProductAction,
  toggleProductAddonLinkAction,
  type CatalogFormState,
} from "@/lib/actions/catalog";
import { formatCurrencyCents } from "@/lib/validators/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";

export type CategoryOption = {
  id: string;
  name: string;
  is_system: boolean;
};

export type ManagedProduct = {
  id: string;
  name: string;
  price_cents: number;
  category_id: string;
  categoryName: string;
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  requires_recipe_inventory: boolean;
  allow_customization: boolean;
  sizes: { id: string; name: string; price_delta_cents: number }[];
  linkedAddonIds: string[];
};

export type AddonOption = {
  id: string;
  name: string;
  price_cents: number;
};

const INITIAL_STATE: CatalogFormState = {};

function ProductForm({
  businessId,
  categories,
  editingProduct,
  onDone,
}: {
  businessId: string;
  categories: CategoryOption[];
  editingProduct: ManagedProduct | null;
  onDone: () => void;
}) {
  const router = useRouter();
  const boundAction = saveProductAction.bind(
    null,
    businessId,
    editingProduct?.id ?? null
  );
  const [state, action, pending] = useActionState(boundAction, INITIAL_STATE);

  return (
    <form
      action={async (formData) => {
        await action(formData);
        router.refresh();
      }}
      className="space-y-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="prod-name" className="text-xs font-semibold text-foreground">
            Product name *
          </label>
          <Input
            id="prod-name"
            name="name"
            required
            defaultValue={editingProduct?.name ?? ""}
            placeholder="e.g., Iced Spanish Latte"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="prod-price" className="text-xs font-semibold text-foreground">
            Price (PHP) *
          </label>
          <Input
            id="prod-price"
            name="pricePesos"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={
              editingProduct ? (editingProduct.price_cents / 100).toFixed(2) : ""
            }
            placeholder="140.00"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="prod-category" className="text-xs font-semibold text-foreground">
            Category *
          </label>
          <Select
            id="prod-category"
            name="categoryId"
            defaultValue={editingProduct?.category_id ?? categories[0]?.id ?? ""}
            required
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prod-image" className="text-xs font-semibold text-foreground">
            Product image
          </label>
          <input
            id="prod-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="block w-full text-xs text-muted file:mr-3 file:rounded-xl file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:text-xs file:font-semibold file:text-accent"
          />
        </div>
      </div>

      {/* Strictly the 4 required checkboxes — no unnecessary Description or Event Tie-in fields */}
      <div className="grid gap-2.5 rounded-2xl border border-border-warm bg-background p-4 sm:grid-cols-2">
        <label className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer">
          <input
            type="checkbox"
            name="isAvailable"
            defaultChecked={editingProduct ? editingProduct.is_available : true}
            className="h-4 w-4 rounded accent-accent"
          />
          Available for Customers
        </label>
        <label className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer">
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={editingProduct ? editingProduct.is_featured : false}
            className="h-4 w-4 rounded accent-accent"
          />
          Featured Drink
        </label>
        <label className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer">
          <input
            type="checkbox"
            name="requiresRecipeInventory"
            defaultChecked={
              editingProduct ? editingProduct.requires_recipe_inventory : false
            }
            className="h-4 w-4 rounded accent-accent"
          />
          Requires Recipe Inventory
        </label>
        <label className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer">
          <input
            type="checkbox"
            name="allowCustomization"
            defaultChecked={
              editingProduct ? editingProduct.allow_customization : true
            }
            className="h-4 w-4 rounded accent-accent"
          />
          Drink Customization
        </label>
      </div>

      {state.error ? (
        <p className="text-xs text-danger">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="text-xs text-matcha">{state.success}</p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending
            ? "Saving..."
            : editingProduct
            ? "Update Product"
            : "Add Product"}
        </Button>
        {editingProduct ? (
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel Editing
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function ProductsManager({
  businessId,
  categories,
  products,
  addons,
}: {
  businessId: string;
  categories: CategoryOption[];
  products: ManagedProduct[];
  addons: AddonOption[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<ManagedProduct | null>(null);
  const [pending, startTransition] = useTransition();
  const [sizeInputs, setSizeInputs] = useState<
    Record<string, { name: string; delta: string }>
  >({});
  const [addonName, setAddonName] = useState("");
  const [addonPrice, setAddonPrice] = useState("");

  const [catState, catAction, catPending] = useActionState(
    createCustomCategoryAction.bind(null, businessId),
    INITIAL_STATE
  );

  function handleArchiveOrDelete(productId: string) {
    startTransition(async () => {
      await archiveOrDeleteProductAction(businessId, productId);
      router.refresh();
    });
  }

  function handleAddSize(productId: string) {
    const entry = sizeInputs[productId];
    if (!entry?.name.trim()) return;
    startTransition(async () => {
      await addProductSizeAction(
        businessId,
        productId,
        entry.name.trim(),
        Number(entry.delta || 0)
      );
      setSizeInputs((prev) => ({ ...prev, [productId]: { name: "", delta: "" } }));
      router.refresh();
    });
  }

  function handleDeleteSize(sizeId: string) {
    startTransition(async () => {
      await deleteProductSizeAction(businessId, sizeId);
      router.refresh();
    });
  }

  function handleCreateAddon() {
    if (!addonName.trim()) return;
    startTransition(async () => {
      await createAddonAction(businessId, addonName.trim(), Number(addonPrice || 0));
      setAddonName("");
      setAddonPrice("");
      router.refresh();
    });
  }

  function handleToggleAddon(productId: string, addonId: string, linked: boolean) {
    startTransition(async () => {
      await toggleProductAddonLinkAction(businessId, productId, addonId, linked);
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="font-display text-xl font-bold text-foreground">
              {editing ? `Edit Product: ${editing.name}` : "Add Product"}
            </h2>
            <ProductForm
              key={editing?.id ?? "new"}
              businessId={businessId}
              categories={categories}
              editingProduct={editing}
              onDone={() => setEditing(null)}
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-display text-base font-bold text-foreground">
                Manage Categories
              </h2>
              <form action={catAction} className="flex gap-2">
                <Input name="name" placeholder="Custom category name" required />
                <Button type="submit" size="sm" disabled={catPending}>
                  Add
                </Button>
              </form>
              {catState.error ? (
                <p className="text-xs text-danger">{catState.error}</p>
              ) : null}
              {catState.success ? (
                <p className="text-xs text-matcha">{catState.success}</p>
              ) : null}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {categories.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-full border border-border-warm bg-background px-2.5 py-1 text-[11px] font-medium text-muted"
                  >
                    {c.name}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-display text-base font-bold text-foreground">
                Shop Add-ons
              </h2>
              <div className="flex gap-2">
                <Input
                  value={addonName}
                  onChange={(e) => setAddonName(e.target.value)}
                  placeholder="e.g., Oat Milk"
                />
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={addonPrice}
                  onChange={(e) => setAddonPrice(e.target.value)}
                  placeholder="PHP"
                  className="w-24"
                />
                <Button
                  size="sm"
                  onClick={handleCreateAddon}
                  disabled={pending}
                  className="shrink-0"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {addons.map((a) => (
                  <span
                    key={a.id}
                    className="rounded-xl border border-border-warm bg-background px-2.5 py-1 text-xs"
                  >
                    {a.name}{" "}
                    <span className="font-mono text-accent">
                      +{formatCurrencyCents(a.price_cents)}
                    </span>
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Product Catalog Table / Cards */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-foreground">
          Menu Products ({products.length})
        </h2>

        {products.length === 0 ? (
          <Card>
            <CardContent className="flex items-center gap-3 py-8 text-sm text-muted">
              <Coffee className="h-5 w-5 text-accent" />
              No products added yet. Use the form above to add your first drink.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {products.map((prod) => {
              const sizeInput = sizeInputs[prod.id] ?? { name: "", delta: "" };
              return (
                <Card key={prod.id}>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3.5">
                        {prod.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={prod.image_url}
                            alt={prod.name}
                            className="h-14 w-14 rounded-xl border border-border-warm object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-surface-muted text-accent">
                            <Coffee className="h-6 w-6" />
                          </div>
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold text-foreground">
                              {prod.name}
                            </h3>
                            <span className="font-mono text-sm font-semibold text-accent">
                              {formatCurrencyCents(prod.price_cents)}
                            </span>
                          </div>
                          <p className="text-xs text-muted">
                            {prod.categoryName} •{" "}
                            {prod.is_available ? "Available" : "Hidden"}
                            {prod.is_featured ? " • Featured" : ""}
                            {prod.requires_recipe_inventory ? " • Recipe Tracked" : ""}
                            {prod.allow_customization ? " • Customizable" : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditing(prod)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => handleArchiveOrDelete(prod.id)}
                          className="text-danger border-danger/30 hover:bg-danger-soft"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      </div>
                    </div>

                    {/* Sizes & Add-on Links */}
                    <div className="grid gap-4 border-t border-border-warm pt-4 lg:grid-cols-2">
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Drink Sizes
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {prod.sizes.map((s) => (
                            <span
                              key={s.id}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border-warm bg-background px-2.5 py-1 text-xs"
                            >
                              {s.name} ({s.price_delta_cents >= 0 ? "+" : ""}
                              {formatCurrencyCents(s.price_delta_cents)})
                              <button
                                type="button"
                                onClick={() => handleDeleteSize(s.id)}
                                className="text-muted hover:text-danger cursor-pointer"
                                aria-label={`Remove size ${s.name}`}
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <Input
                            placeholder="Size (e.g. 16oz)"
                            value={sizeInput.name}
                            onChange={(e) =>
                              setSizeInputs((prev) => ({
                                ...prev,
                                [prod.id]: { ...sizeInput, name: e.target.value },
                              }))
                            }
                          />
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="+PHP"
                            value={sizeInput.delta}
                            onChange={(e) =>
                              setSizeInputs((prev) => ({
                                ...prev,
                                [prod.id]: { ...sizeInput, delta: e.target.value },
                              }))
                            }
                            className="w-24"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAddSize(prod.id)}
                            disabled={pending}
                          >
                            Add Size
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                          Linked Add-ons
                        </p>
                        {addons.length === 0 ? (
                          <p className="text-xs text-muted">
                            Create add-ons above to link them to this drink.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {addons.map((addon) => {
                              const linked = prod.linkedAddonIds.includes(addon.id);
                              return (
                                <button
                                  key={addon.id}
                                  type="button"
                                  disabled={pending}
                                  onClick={() =>
                                    handleToggleAddon(prod.id, addon.id, !linked)
                                  }
                                  className={`rounded-xl border px-3 py-1 text-xs transition-colors cursor-pointer ${
                                    linked
                                      ? "border-accent bg-accent-soft font-semibold text-foreground"
                                      : "border-border-warm bg-background text-muted hover:text-foreground"
                                  }`}
                                >
                                  {linked ? "✓ " : "+ "}
                                  {addon.name}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
