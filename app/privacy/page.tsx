import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How RideCoffee collects, uses, and protects account, order, and coffee shop information.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <h1 className="font-display text-3xl font-bold text-foreground">
          Privacy Policy
        </h1>
        <p className="text-sm text-muted">
          Effective Date: December 9, 2026 • RideCoffee Platform
        </p>
      </div>

      <Card>
        <CardContent className="space-y-6 p-6 text-sm leading-relaxed text-foreground/90 sm:p-8">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-foreground">
              1. Information We Collect
            </h2>
            <p className="text-muted">
              When you register or sign in to RideCoffee using email and password or
              Google Sign-In, we store your name, email address, and optional profile
              avatar so you can browse coffee shops, place pickup orders, manage shop
              storefronts, and equip earned profile borders.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-foreground">
              2. How We Use Your Information
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-muted">
              <li>
                Authenticate your account and protect access to customer orders and
                business workspaces.
              </li>
              <li>
                Share pickup order details (items, customizations, and customer name)
                exclusively with the independent coffee shop fulfilling your order.
              </li>
              <li>
                Track event participation and grant earned profile borders to your
                account.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-foreground">
              3. Data Security &amp; Multi-Business Isolation
            </h2>
            <p className="text-muted">
              RideCoffee uses Supabase Authentication and PostgreSQL Row Level Security
              (RLS). Customers can only access their own orders and profiles, while
              business owners and authorized staff can only access workspaces belonging
              to businesses where they hold valid membership.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-foreground">
              4. Payments &amp; Pickup Scope
            </h2>
            <p className="text-muted">
              RideCoffee currently operates as a pickup-only platform using Cash on
              Pickup at the coffee shop counter. We do not collect or store payment
              card numbers or delivery home addresses.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-foreground">
              5. Your Account Controls
            </h2>
            <p className="text-muted">
              You can update your profile information or manage equipped borders from
              your{" "}
              <Link href="/profile" className="font-medium text-accent hover:underline">
                Profile settings
              </Link>
              . Business owners can also manage storefront availability, staff access,
              and business lifecycle settings in their business dashboard.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
