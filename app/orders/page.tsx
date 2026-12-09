import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Receipt, Store } from "lucide-react";
import { requireAuthIdentity } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatCurrencyCents } from "@/lib/validators/common";
import { type OrderStatus } from "@/lib/types/domain";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderStatusBadge } from "@/components/ui/status-badge";

async function OrdersListContent() {
  const identity = await requireAuthIdentity("/orders");
  const supabase = await createClient();

  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id, order_number, status, payment_status, total_cents, created_at, business:businesses(name, slug)"
    )
    .eq("customer_id", identity.id)
    .order("created_at", { ascending: false });

  if (!orders || orders.length === 0) {
    return (
      <EmptyState
        icon={<Receipt className="h-6 w-6" />}
        title="No pickup orders yet"
        description="Once you place an order at a registered coffee shop, you can track preparation and Cash on Pickup status here."
        action={
          <Link
            href="/shops"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Browse Coffee Shops
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const biz = Array.isArray(order.business)
          ? order.business[0]
          : order.business;

        return (
          <Link key={order.id} href={`/orders/${order.id}`} className="block group">
            <Card className="transition-all duration-150 group-hover:border-accent/40 group-hover:shadow-md">
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-foreground">
                      {order.order_number}
                    </span>
                    <OrderStatusBadge status={order.status as OrderStatus} />
                  </div>
                  <p className="flex items-center gap-1.5 text-sm text-muted">
                    <Store className="h-3.5 w-3.5 text-accent" />
                    <span>{biz?.name ?? "Coffee Shop"}</span>
                    <span>•</span>
                    <span>{new Date(order.created_at).toLocaleString()}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <p className="font-mono text-base font-bold text-foreground">
                      {formatCurrencyCents(order.total_cents)}
                    </p>
                    <p className="text-[11px] uppercase tracking-wider text-muted">
                      {order.payment_status === "paid"
                        ? "Cash Paid"
                        : "Cash on Pickup"}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted group-hover:text-accent" />
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Customer Orders
        </p>
        <h1 className="font-display text-3xl font-bold text-foreground">
          My Pickup Orders
        </h1>
      </div>

      <Suspense
        fallback={<div className="h-72 animate-pulse rounded-2xl bg-surface-muted" />}
      >
        <OrdersListContent />
      </Suspense>
    </div>
  );
}
