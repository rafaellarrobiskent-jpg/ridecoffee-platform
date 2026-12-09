import * as React from "react";

export type BorderVisualStyle = {
  variant?: "starter" | "matcha" | "gold" | "obsidian" | "custom";
  ringClass?: string;
  badgeText?: string;
};

const BORDER_STYLE_MAP: Record<string, string> = {
  starter: "rc-border-starter",
  matcha: "rc-border-matcha",
  gold: "rc-border-gold",
  obsidian: "rc-border-obsidian",
};

type AvatarWithBorderProps = {
  name: string | null | undefined;
  avatarUrl?: string | null;
  borderSlug?: string | null;
  borderStyle?: BorderVisualStyle | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
};

const SIZE_CLASSES: Record<NonNullable<AvatarWithBorderProps["size"]>, string> = {
  sm: "h-9 w-9 p-[2.5px] text-xs",
  md: "h-12 w-12 p-[3px] text-sm",
  lg: "h-20 w-20 p-[4px] text-xl",
  xl: "h-24 w-24 p-[5px] text-2xl",
};

export function resolveBorderClass(
  borderSlug?: string | null,
  borderStyle?: BorderVisualStyle | null
): string {
  if (borderStyle?.ringClass && BORDER_STYLE_MAP[borderStyle.ringClass]) {
    return BORDER_STYLE_MAP[borderStyle.ringClass];
  }
  if (borderStyle?.variant && BORDER_STYLE_MAP[borderStyle.variant]) {
    return BORDER_STYLE_MAP[borderStyle.variant];
  }
  if (borderSlug === "ridecoffee-starter-border") {
    return "rc-border-starter";
  }
  if (borderSlug?.includes("matcha")) return "rc-border-matcha";
  if (borderSlug?.includes("gold") || borderSlug?.includes("reserve")) {
    return "rc-border-gold";
  }
  if (borderSlug) return "rc-border-obsidian";
  return "bg-border-warm";
}

export function AvatarWithBorder({
  name,
  avatarUrl,
  borderSlug,
  borderStyle,
  size = "md",
  className = "",
}: AvatarWithBorderProps) {
  const initial = (name?.trim().charAt(0) || "R").toUpperCase();
  const hasBorder = Boolean(borderSlug || borderStyle?.variant || borderStyle?.ringClass);
  const frameClass = hasBorder
    ? resolveBorderClass(borderSlug, borderStyle)
    : "bg-border-warm";

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full transition-transform duration-200 ${SIZE_CLASSES[size]} ${frameClass} ${className}`}
      aria-label={name ? `${name} avatar` : "User avatar"}
    >
      <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-surface-muted ring-2 ring-surface">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={name ?? "Profile avatar"}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-semibold text-foreground">{initial}</span>
        )}
      </div>
    </div>
  );
}
