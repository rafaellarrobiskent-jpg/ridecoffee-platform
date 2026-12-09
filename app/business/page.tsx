import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Building2, Store, Users } from "lucide-react";
import { requireVerifiedUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { type BusinessStatus } from "@/lib/types/domain";
import { BusinessStatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateBusinessForm } from "@/components/business/create-business-form";
import { RequestMembershipForm } from "@/components/business/request-membership-form";

async function BusinessHubContent() {
  const user = await requireVerifiedUser("/business");
  const supabase = await createClient();

  const [{ data: ownedBusinesses }, { data: memberships }] = await Promise.all([
    supabase
      .from("businesses")
      .select("id, name, slug, tagline, status, logo_url, created_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("business_memberships")
      .select(
        "id, role, status, business:businesses(id, name, slug, tagline, status, logo_url)"
      )
      .eq("user_id", user.id)
      .in("status", ["active", "pending"]),
  ]);

  const staffWorkspaces = (memberships ?? [])
    .map((m) => {
      const b = Array.isArray(m.business) ? m.business[0] : m.business;
      if (!b) return null;
      return { ...m, business: b };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_0.9fr]">
      <div className="space-y-8">
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
            <Store className="h-4 w-4" />
            Businesses You Own
          </div>

          {!ownedBusinesses || ownedBusinesses.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-6 w-6" />}
              title="No coffee shops owned yet"
              description="Register your own coffee business on the right to manage products, inventory, staff, pickup orders, and events."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {ownedBusinesses.map((biz) => (
                <Link
                  key={biz.id}
                  href={`/business/${biz.id}/overview`}
                  className="group block"
                >
                  <Card className="h-full transition-all duration-150 group-hover:border-accent/40 group-hover:shadow-md">
                    <CardContent className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-lg font-bold text-foreground">
                          {biz.name}
                        </h2>
                        <BusinessStatusBadge status={biz.status as BusinessStatus} />
                      </div>
                      {biz.tagline ? (
                        <p className="text-xs text-muted line-clamp-2">{biz.tagline}</p>
                      ) : null}
                      <div className="flex items-center justify-between pt-2 text-xs font-semibold text-accent">
                        <span>Owner Workspace</span>
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-matcha">
            <Users className="h-4 w-4" />
            Staff Memberships
          </div>

          {staffWorkspaces.length === 0 ? (
            <Card>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted">
                  Have a staff invitation link? Open it while signed in, or request
                  membership to a shop below using its storefront slug.
                </p>
                <RequestMembershipForm />
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {staffWorkspaces.map((m) => (
                  <Card key={m.id}>
                    <CardContent className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-base font-bold text-foreground">
                            {m.business.name}
                          </h3>
                          <p className="text-xs capitalize text-muted">
                            Role: {m.role} • {m.status}
                          </p>
                        </div>
                        <BusinessStatusBadge
                          status={m.business.status as BusinessStatus}
                        />
                      </div>
                      {m.status === "active" ? (
                        <Link
                          href={`/business/${m.business.id}/orders`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                        >
                          Open Staff Workspace <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <p className="text-xs text-warning">
                          Waiting for owner/manager approval
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Card>
                <CardContent className="space-y-3">
                  <p className="text-xs font-semibold text-foreground">
                    Join another shop team
                  </p>
                  <RequestMembershipForm />
                </CardContent>
              </Card>
            </div>
          )}
        </section>
      </div>

      <div>
        <Card>
          <CardContent className="space-y-5 p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                New Storefront
              </p>
              <h2 className="font-display text-2xl font-bold text-foreground">
                Register a Coffee Business
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                You can own multiple independent coffee shops under one account.
              </p>
            </div>
            <CreateBusinessForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function BusinessHubPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          RideCoffee for Shops
        </p>
        <h1 className="font-display text-3xl font-bold text-foreground">
          Business Hub
        </h1>
      </div>

      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />}
      >
        <BusinessHubContent />
      </Suspense>
    </div>
  );
}
