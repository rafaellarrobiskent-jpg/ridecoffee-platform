import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  Receipt,
  TrendingUp,
} from "lucide-react";
import { requireBusinessAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatCurrencyCents } from "@/lib/validators/common";
import { type OrderStatus } from "@/lib/types/domain";
import { Card, CardContent } from "@/components/ui/card";
import { OrderStatusBadge } from "@/components/ui/status-badge";

async function OverviewContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  const access = await requireBusinessAccess(businessId);
  const supabase = await createClient();

  const [
    { data: orders },
    { data: orderItems },
    { data: ingredients },
    { data: recentActivity },
  ] = await Promise.all([
    supabase
      .from("orders")
      .select("id, order_number, status, payment_status, total_cents, created_at")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false }),
    supabase
      .from("order_items")
      .select("product_name_snapshot, quantity, order:orders!inner(status)")
      .eq("business_id", businessId),
    supabase
      .from("ingredients")
      .select("id, name, unit, current_quantity, low_stock_threshold")
      .eq("business_id", businessId)
      .order("name", { ascending: true }),
    supabase
      .from("order_status_events")
      .select("id, to_status, note, created_at, order:orders(order_number)")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const allOrders = orders ?? [];
  const totalOrders = allOrders.length;
  const completedOrders = allOrders.filter((o) => o.status === "completed");
  const pendingOrders = allOrders.filter((o) =>
    ["pending", "accepted", "preparing", "ready_for_pickup"].includes(o.status)
  );
  // Cancelled orders strictly excluded from completed sales!
  const completedSalesCents = completedOrders.reduce(
    (sum, o) => sum + (o.total_cents ?? 0),
    0
  );

  // Popular products (exclude cancelled orders)
  const popularityMap = new Map<string, number>();
  for (const item of orderItems ?? []) {
    const o = Array.isArray(item.order) ? item.order[0] : item.order;
    if (o?.status === "cancelled") continue;
    popularityMap.set(
      item.product_name_snapshot,
      (popularityMap.get(item.product_name_snapshot) ?? 0) + item.quantity
    );
  }
  const popularProducts = [...popularityMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const lowStockIngredients = (ingredients ?? []).filter(
    (ing) => Number(ing.current_quantity) <= Number(ing.low_stock_threshold)
  );

  const canViewReports = access.isOwner || access.permissions.can_view_reports;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Business Overview
        </h1>
        <p className="text-sm text-muted">
          Live pickup order performance and store activity for {access.business.name}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Total Orders</span>
              <Receipt className="h-4 w-4 text-accent" />
            </div>
            <p className="font-mono text-2xl font-bold text-foreground">
              {totalOrders}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Active Queue</span>
              <Clock className="h-4 w-4 text-warning" />
            </div>
            <p className="font-mono text-2xl font-bold text-foreground">
              {pendingOrders.length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Completed Orders</span>
              <CheckCircle2 className="h-4 w-4 text-matcha" />
            </div>
            <p className="font-mono text-2xl font-bold text-foreground">
              {completedOrders.length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Completed Cash Sales</span>
              <Banknote className="h-4 w-4 text-matcha" />
            </div>
            <p className="font-mono text-2xl font-bold text-accent">
              {canViewReports ? formatCurrencyCents(completedSalesCents) : "Restricted"}
            </p>
          </CardContent>
        </Card>
      </div>

      {lowStockIngredients.length > 0 ? (
        <div className="rounded-2xl border border-warning/35 bg-warning-soft p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <AlertTriangle className="h-4 w-4 text-warning" />
            Low-Stock Ingredient Alerts ({lowStockIngredients.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStockIngredients.map((ing) => (
              <span
                key={ing.id}
                className="rounded-xl border border-warning/30 bg-surface px-3 py-1 text-xs font-medium text-foreground"
              >
                {ing.name}: {ing.current_quantity} {ing.unit}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-accent" />
                Popular Products
              </h2>
              <Link
                href={`/business/${businessId}/products`}
                className="text-xs font-medium text-accent hover:underline"
              >
                Manage menu
              </Link>
            </div>
            {popularProducts.length === 0 ? (
              <p className="text-sm text-muted">
                No product order data yet. Completed and active orders will appear here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {popularProducts.map(([name, qty]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded-xl border border-border-warm bg-background px-4 py-2.5 text-sm"
                  >
                    <span className="font-medium text-foreground">{name}</span>
                    <span className="font-mono text-xs font-semibold text-accent">
                      {qty} sold
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-foreground">
                Recent Activity
              </h2>
              <Link
                href={`/business/${businessId}/orders`}
                className="text-xs font-medium text-accent hover:underline"
              >
                Open order queue
              </Link>
            </div>
            {!recentActivity || recentActivity.length === 0 ? (
              <p className="text-sm text-muted">
                No order activity recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentActivity.map((act) => {
                  const ord = Array.isArray(act.order) ? act.order[0] : act.order;
                  return (
                    <div
                      key={act.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-background px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-foreground">
                            {ord?.order_number ?? "Order"}
                          </span>
                          <OrderStatusBadge status={act.to_status as OrderStatus} />
                        </div>
                        {act.note ? (
                          <p className="text-muted truncate">{act.note}</p>
                        ) : null}
                      </div>
                      <span className="font-mono text-[11px] text-muted shrink-0">
                        {new Date(act.created_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function BusinessOverviewPage(props: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />}
    >
      <OverviewContent params={props.params} />
    </Suspense>
  );
}
