import Link from "next/link";
import { Coffee } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border-warm bg-surface/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white">
            <Coffee className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-base font-semibold text-foreground">
              RideCoffee
            </p>
            <p className="text-xs text-muted">
              Pickup-only specialty coffee marketplace • Cash on Pickup
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-sm text-muted">
          <Link href="/shops" className="hover:text-foreground transition-colors">
            Coffee Shops
          </Link>
          <Link href="/events" className="hover:text-foreground transition-colors">
            Events &amp; Borders
          </Link>
          <Link href="/orders" className="hover:text-foreground transition-colors">
            Pickup Orders
          </Link>
          <Link href="/business" className="hover:text-foreground transition-colors">
            For Coffee Shops
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-foreground transition-colors">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
