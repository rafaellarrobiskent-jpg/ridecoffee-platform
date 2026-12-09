import { Suspense } from "react";
import Link from "next/link";
import { Coffee, ShoppingBag, Store, Sparkles, UserCheck } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { AvatarWithBorder, type BorderVisualStyle } from "@/components/ui/avatar-with-border";
import { MobileNavMenu } from "@/components/layout/mobile-nav-menu";

async function NavAuthSection() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Link
          href="/login"
          className="whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-medium text-muted hover:bg-surface-muted hover:text-foreground transition-colors sm:px-3.5 sm:text-sm"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          className="whitespace-nowrap rounded-xl bg-accent px-3 py-2 text-xs font-medium text-white shadow-sm hover:bg-accent-hover transition-colors sm:px-4 sm:text-sm"
        >
          Join <span className="hidden sm:inline">RideCoffee</span>
        </Link>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Link
          href="/login"
          className="whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-medium text-muted hover:bg-surface-muted hover:text-foreground transition-colors sm:px-3.5 sm:text-sm"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          className="whitespace-nowrap rounded-xl bg-accent px-3 py-2 text-xs font-medium text-white shadow-sm hover:bg-accent-hover transition-colors sm:px-4 sm:text-sm"
        >
          Join <span className="hidden sm:inline">RideCoffee</span>
        </Link>
      </div>
    );
  }

  const [{ data: profile }, { data: cart }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "full_name, avatar_url, equipped_border:profile_borders(slug, css_config)"
      )
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("carts")
      .select("id, cart_items(quantity)")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const cartCount = Array.isArray(cart?.cart_items)
    ? cart.cart_items.reduce(
        (sum: number, item: { quantity?: number }) => sum + (item.quantity ?? 0),
        0
      )
    : 0;

  const equippedBorder = Array.isArray(profile?.equipped_border)
    ? profile?.equipped_border[0]
    : profile?.equipped_border;

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link
        href="/cart"
        className="relative flex h-10 items-center gap-2 rounded-xl border border-border-warm bg-surface px-3 text-sm font-medium text-foreground hover:bg-surface-muted transition-colors"
        aria-label="Pickup cart"
      >
        <ShoppingBag className="h-4 w-4 text-accent" />
        <span className="hidden sm:inline">Cart</span>
        {cartCount > 0 ? (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white">
            {cartCount}
          </span>
        ) : null}
      </Link>

      <Link
        href="/orders"
        className="hidden md:inline-flex h-10 items-center rounded-xl px-3 text-sm font-medium text-muted hover:bg-surface-muted hover:text-foreground transition-colors"
      >
        Orders
      </Link>

      <Link
        href="/profile"
        className="flex items-center gap-2.5 rounded-full border border-border-warm bg-surface py-1 pl-1 pr-3 hover:bg-surface-muted transition-colors"
      >
        <AvatarWithBorder
          name={profile?.full_name || "Member"}
          avatarUrl={profile?.avatar_url}
          borderSlug={equippedBorder?.slug ?? null}
          borderStyle={(equippedBorder?.css_config as BorderVisualStyle) ?? null}
          size="sm"
        />
        <span className="hidden sm:inline max-w-[120px] truncate text-sm font-medium text-foreground">
          {profile?.full_name || "Profile"}
        </span>
      </Link>
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border-warm/80 bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 group">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-foreground text-background shadow-sm transition-transform group-hover:scale-105 sm:h-10 sm:w-10">
              <Coffee className="h-5 w-5 text-accent-soft" />
            </span>
            <div className="min-w-0 leading-tight">
              <span className="font-display text-base font-bold tracking-tight text-foreground sm:text-lg">
                RideCoffee
              </span>
              <span className="hidden sm:block text-[10px] font-medium uppercase tracking-widest text-muted">
                Pickup Marketplace
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1 text-sm font-medium text-muted">
            <Link
              href="/shops"
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 hover:bg-surface-muted hover:text-foreground transition-colors"
            >
              <Store className="h-4 w-4 text-accent" />
              Coffee Shops
            </Link>
            <Link
              href="/events"
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 hover:bg-surface-muted hover:text-foreground transition-colors"
            >
              <Sparkles className="h-4 w-4 text-accent" />
              Events &amp; Rewards
            </Link>
            <Link
              href="/business"
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 hover:bg-surface-muted hover:text-foreground transition-colors"
            >
              <UserCheck className="h-4 w-4 text-matcha" />
              Business Hub
            </Link>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Suspense
            fallback={
              <div className="h-10 w-28 animate-pulse rounded-xl bg-surface-muted" />
            }
          >
            <NavAuthSection />
          </Suspense>
          <MobileNavMenu />
        </div>
      </div>
    </header>
  );
}
