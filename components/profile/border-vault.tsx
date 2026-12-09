"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { equipBorderAction } from "@/lib/actions/profile";
import { AvatarWithBorder, type BorderVisualStyle } from "@/components/ui/avatar-with-border";
import { Button } from "@/components/ui/button";

export type OwnedBorder = {
  borderId: string;
  slug: string;
  name: string;
  description: string;
  cssConfig: BorderVisualStyle | null;
  sourceType: string;
  acquiredAt: string;
};

export function BorderVault({
  userName,
  avatarUrl,
  equippedBorderId,
  ownedBorders,
}: {
  userName: string;
  avatarUrl: string | null;
  equippedBorderId: string | null;
  ownedBorders: OwnedBorder[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleEquip(borderId: string | null) {
    setError(null);
    startTransition(async () => {
      const res = await equipBorderAction(borderId);
      if (res.error) {
        setError(res.error);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div id="border-vault" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            Profile Border Vault
          </h2>
          <p className="text-xs text-muted">
            Owned borders remain yours permanently. Equip or unequip any frame anytime.
          </p>
        </div>

        {equippedBorderId ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleEquip(null)}
            disabled={pending}
          >
            Unequip Active Border
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ownedBorders.map((border) => {
          const isEquipped = border.borderId === equippedBorderId;
          return (
            <div
              key={border.borderId}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                isEquipped
                  ? "border-accent bg-accent-soft/35"
                  : "border-border-warm bg-background"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <AvatarWithBorder
                  name={userName}
                  avatarUrl={avatarUrl}
                  borderSlug={border.slug}
                  borderStyle={border.cssConfig}
                  size="md"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground truncate">
                      {border.name}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    {border.description}
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-muted/80">
                    {border.sourceType === "starter" ? "Starter Reward" : "Event Reward"}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                {isEquipped ? (
                  <div className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-matcha-soft text-xs font-semibold text-matcha">
                    <Check className="h-4 w-4" />
                    Equipped
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEquip(border.borderId)}
                    disabled={pending}
                    className="w-full"
                  >
                    {pending ? "Updating..." : "Equip Border"}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
