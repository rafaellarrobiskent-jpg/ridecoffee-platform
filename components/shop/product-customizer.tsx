"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CupSoda, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { addToCartAction } from "@/lib/actions/cart";
import { calculateDrinkUnitPriceCents, calculateLineTotalCents } from "@/lib/pricing";
import { formatCurrencyCents } from "@/lib/validators/common";
import { ICE_LEVEL_OPTIONS, SUGAR_LEVEL_OPTIONS } from "@/lib/types/domain";
import { Button } from "@/components/ui/button";

export type StorefrontSize = {
  id: string;
  name: string;
  price_delta_cents: number;
  is_available: boolean;
};

export type StorefrontAddon = {
  id: string;
  name: string;
  price_cents: number;
  is_available: boolean;
};

export type StorefrontProduct = {
  id: string;
  business_id: string;
  name: string;
  price_cents: number;
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  allow_customization: boolean;
  categoryName: string;
  categorySlug: string;
  sizes: StorefrontSize[];
  addons: StorefrontAddon[];
  allowSugarLevel: boolean;
  sugarLevels: string[];
  allowIceLevel: boolean;
  iceLevels: string[];
};

export function StorefrontProductCard({
  product,
  shopName,
  shopSlug,
  shopAcceptsOrders,
  isOwnShop = false,
  isAuthenticated,
}: {
  product: StorefrontProduct;
  shopName: string;
  shopSlug: string;
  shopAcceptsOrders: boolean;
  isOwnShop?: boolean;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(
    product.sizes.find((s) => s.is_available)?.id ?? null
  );
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [sugarLevel, setSugarLevel] = useState<string>(
    product.sugarLevels[2] ?? SUGAR_LEVEL_OPTIONS[2]
  );
  const [iceLevel, setIceLevel] = useState<string>(
    product.iceLevels[2] ?? ICE_LEVEL_OPTIONS[2]
  );
  const [quantity, setQuantity] = useState(1);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [replacePrompt, setReplacePrompt] = useState<{
    existingBusinessName: string;
  } | null>(null);
  const [addedToast, setAddedToast] = useState(false);

  const selectedSize = useMemo(
    () => product.sizes.find((s) => s.id === selectedSizeId) ?? null,
    [product.sizes, selectedSizeId]
  );

  const selectedAddonPrices = useMemo(
    () =>
      product.addons
        .filter((a) => selectedAddons.includes(a.id))
        .map((a) => a.price_cents),
    [product.addons, selectedAddons]
  );

  const unitPrice = calculateDrinkUnitPriceCents({
    basePriceCents: product.price_cents,
    sizeDeltaCents: selectedSize?.price_delta_cents ?? 0,
    addonPriceCents: selectedAddonPrices,
  });

  const lineTotal = calculateLineTotalCents(unitPrice, quantity);

  function toggleAddon(addonId: string) {
    setSelectedAddons((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  }

  function openCustomizer() {
    if (!isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(`/shops/${shopSlug}`)}`);
      return;
    }
    setFeedback(null);
    setReplacePrompt(null);
    setOpen(true);
  }

  function submitAdd(replaceExistingCart = false) {
    setFeedback(null);
    startTransition(async () => {
      const res = await addToCartAction({
        businessId: product.business_id,
        productId: product.id,
        sizeId: selectedSizeId,
        quantity,
        sugarLevel:
          product.allow_customization && product.allowSugarLevel ? sugarLevel : null,
        iceLevel:
          product.allow_customization && product.allowIceLevel ? iceLevel : null,
        addonIds: product.allow_customization ? selectedAddons : [],
        replaceExistingCart,
      });

      if (res.ok) {
        setOpen(false);
        setReplacePrompt(null);
        setAddedToast(true);
        setTimeout(() => setAddedToast(false), 2600);
        router.refresh();
      } else if (res.needsReplace) {
        setReplacePrompt({
          existingBusinessName: res.existingBusinessName ?? "another coffee shop",
        });
      } else {
        setFeedback(res.error);
      }
    });
  }

  const canOrder = shopAcceptsOrders && product.is_available && !isOwnShop;

  return (
    <>
      <div
        id={`product-${product.id}`}
        className="flex flex-col overflow-hidden rounded-2xl border border-border-warm bg-surface shadow-[0_2px_10px_-4px_rgba(31,21,16,0.06)]"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
          {product.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-accent/55">
              <CupSoda className="h-10 w-10" />
            </div>
          )}
          {product.is_featured ? (
            <span className="absolute left-3 top-3 rounded-full bg-foreground/85 px-2.5 py-0.5 text-[11px] font-medium text-background">
              Featured
            </span>
          ) : null}
          {!product.is_available ? (
            <span className="absolute right-3 top-3 rounded-full bg-danger px-2.5 py-0.5 text-[11px] font-medium text-white">
              Sold out
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              {product.categoryName}
            </p>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-foreground">
                {product.name}
              </h3>
              <span className="font-mono text-sm font-semibold text-accent shrink-0">
                {formatCurrencyCents(product.price_cents)}
              </span>
            </div>
            {product.allow_customization ? (
              <p className="text-xs text-muted">
                Customizable size, sugar, ice &amp; add-ons
              </p>
            ) : null}
          </div>

          <div className="mt-4">
            <Button
              variant={addedToast ? "secondary" : "primary"}
              size="sm"
              disabled={!canOrder}
              onClick={openCustomizer}
              className="w-full"
            >
              {addedToast ? (
                <>
                  <Check className="h-4 w-4 text-matcha" />
                  Added to Pickup Cart
                </>
              ) : isOwnShop ? (
                "Your Own Shop"
              ) : !shopAcceptsOrders ? (
                "Shop Currently Paused"
              ) : !product.is_available ? (
                "Unavailable"
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  {product.allow_customization ? "Customize & Add" : "Add to Cart"}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`customize-title-${product.id}`}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border-warm bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-border-warm pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  {shopName}
                </p>
                <h2
                  id={`customize-title-${product.id}`}
                  className="font-display text-xl font-bold text-foreground"
                >
                  {product.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl p-1.5 text-muted hover:bg-surface-muted hover:text-foreground cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {product.sizes.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    Drink Size
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {product.sizes
                      .filter((s) => s.is_available)
                      .map((size) => {
                        const active = selectedSizeId === size.id;
                        return (
                          <button
                            key={size.id}
                            type="button"
                            onClick={() => setSelectedSizeId(size.id)}
                            className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                              active
                                ? "border-accent bg-accent-soft text-foreground font-semibold"
                                : "border-border-warm bg-background text-muted hover:text-foreground"
                            }`}
                          >
                            <span className="block">{size.name}</span>
                            <span className="font-mono text-[11px] text-accent">
                              {size.price_delta_cents === 0
                                ? "Standard"
                                : `${size.price_delta_cents > 0 ? "+" : ""}${formatCurrencyCents(
                                    size.price_delta_cents
                                  )}`}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              ) : null}

              {product.allow_customization && product.allowSugarLevel ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    Sugar Level
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(product.sugarLevels.length > 0
                      ? product.sugarLevels
                      : [...SUGAR_LEVEL_OPTIONS]
                    ).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setSugarLevel(level)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          sugarLevel === level
                            ? "bg-foreground text-background"
                            : "border border-border-warm bg-background text-muted hover:text-foreground"
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {product.allow_customization && product.allowIceLevel ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    Ice Level
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(product.iceLevels.length > 0
                      ? product.iceLevels
                      : [...ICE_LEVEL_OPTIONS]
                    ).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setIceLevel(level)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          iceLevel === level
                            ? "bg-foreground text-background"
                            : "border border-border-warm bg-background text-muted hover:text-foreground"
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {product.allow_customization && product.addons.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    Add-ons
                  </p>
                  <div className="space-y-2">
                    {product.addons
                      .filter((a) => a.is_available)
                      .map((addon) => {
                        const checked = selectedAddons.includes(addon.id);
                        return (
                          <button
                            key={addon.id}
                            type="button"
                            onClick={() => toggleAddon(addon.id)}
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition-colors cursor-pointer ${
                              checked
                                ? "border-accent bg-accent-soft/70 font-medium text-foreground"
                                : "border-border-warm bg-background text-muted hover:text-foreground"
                            }`}
                          >
                            <span>{addon.name}</span>
                            <span className="font-mono text-accent">
                              +{formatCurrencyCents(addon.price_cents)}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-between rounded-xl border border-border-warm bg-background px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Quantity
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-warm bg-surface text-foreground hover:bg-surface-muted cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center font-mono text-sm font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-warm bg-surface text-foreground hover:bg-surface-muted cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {replacePrompt ? (
                <div className="rounded-2xl border border-warning/35 bg-warning-soft p-4 space-y-3">
                  <p className="text-xs leading-relaxed text-foreground">
                    Your pickup cart currently has items from{" "}
                    <strong>{replacePrompt.existingBusinessName}</strong>. Orders
                    cannot combine drinks from multiple coffee shops. Replace your
                    cart with items from <strong>{shopName}</strong>?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => submitAdd(true)}
                      disabled={pending}
                    >
                      {pending ? "Replacing..." : "Replace Cart & Add"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReplacePrompt(null)}
                      disabled={pending}
                    >
                      Keep Existing Cart
                    </Button>
                  </div>
                </div>
              ) : null}

              {feedback ? (
                <p className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2 text-xs text-danger">
                  {feedback}
                </p>
              ) : null}

              <div className="flex items-center justify-between gap-4 border-t border-border-warm pt-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted">
                    Total (Cash on Pickup)
                  </p>
                  <p className="font-mono text-lg font-bold text-foreground">
                    {formatCurrencyCents(lineTotal)}
                  </p>
                </div>
                <Button
                  size="lg"
                  onClick={() => submitAdd(false)}
                  disabled={pending}
                >
                  {pending ? "Adding..." : "Add to Cart"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
