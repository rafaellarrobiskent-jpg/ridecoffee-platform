import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Banknote, CheckCircle2, Clock, Store } from "lucide-react";
import { requireAuthIdentity } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatCurrencyCents } from "@/lib/validators/common";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/types/domain";
import { Card, CardContent } from "@/components/ui/card";
import { OrderStatusBadge } from "@/components/ui/status-badge";

async function OrderDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const identity = await requireAuthIdentity("/orders");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select(
      "*, business:businesses(id, name, slug, address, phone)"
    )
    .eq("id", id)
    .eq("customer_id", identity.id)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const [{ data: items }, { data: addons }, { data: payment }, { data: timeline }] =
    await Promise.all([
      supabase
        .from("order_items")
        .select("*")
        .eq("order_id", order.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("order_item_addons")
        .select("order_item_id, addon_name_snapshot, addon_price_cents")
        .eq("business_id", order.business_id),
      supabase
        .from("order_payments")
        .select("*")
        .eq("order_id", order.id)
        .maybeSingle(),
      supabase
        .from("order_status_events")
        .select("*")
        .eq("order_id", order.id)
        .order("created_at", { ascending: true }),
    ]);

  const biz = Array.isArray(order.business) ? order.business[0] : order.business;

  return (
    <div className="space-y-6">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to my orders
      </Link>

      {query.placed === "1" ? (
        <div className="flex items-center gap-3 rounded-2xl border border-matcha/30 bg-matcha-soft p-4 text-sm text-foreground">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-matcha" />
          <span>
            Order <strong>{order.order_number}</strong> placed! Wait for the shop to
            prepare your order — pay via <strong>Cash on Delivery (COD)</strong> or{" "}
            <strong>Store Pickup</strong> if you prefer to collect it at the shop.
          </span>
        </div>
      ) : null}

      <Card>
        <CardContent className="space-y-5 p-6">
          <div className="flex flex-col gap-3 border-b border-border-warm pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Pickup Order
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <h1 className="font-mono text-2xl font-bold text-foreground">
                  {order.order_number}
                </h1>
                <OrderStatusBadge status={order.status as OrderStatus} />
              </div>
              <p className="mt-1 text-xs text-muted">
                Placed {new Date(order.created_at).toLocaleString()}
              </p>
            </div>

            {biz ? (
              <div className="rounded-xl border border-border-warm bg-background px-4 py-3 text-xs">
                <Link
                  href={`/shops/${biz.slug}`}
                  className="flex items-center gap-1.5 font-semibold text-accent hover:underline"
                >
                  <Store className="h-3.5 w-3.5" />
                  {biz.name}
                </Link>
                {biz.address ? <p className="mt-1 text-muted">{biz.address}</p> : null}
                {biz.phone ? <p className="text-muted">{biz.phone}</p> : null}
              </div>
            ) : null}
          </div>

          {/* Items */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Ordered Items
            </h2>
            <div className="divide-y divide-border-warm rounded-2xl border border-border-warm bg-background">
              {(items ?? []).map((item) => {
                const itemAddons = (addons ?? []).filter(
                  (a) => a.order_item_id === item.id
                );
                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 p-4"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">
                        {item.quantity}x {item.product_name_snapshot}
                      </p>
                      <p className="text-xs text-muted">
                        {[
                          item.size_name_snapshot
                            ? `Size: ${item.size_name_snapshot}`
                            : null,
                          item.sugar_level ? `Sugar: ${item.sugar_level}` : null,
                          item.ice_level ? `Ice: ${item.ice_level}` : null,
                        ]
                          .filter(Boolean)
                          .join(" • ") || "Standard preparation"}
                      </p>
                      {itemAddons.length > 0 ? (
                        <p className="text-xs text-accent">
                          Add-ons:{" "}
                          {itemAddons
                            .map(
                              (a) =>
                                `${a.addon_name_snapshot} (+${formatCurrencyCents(
                                  a.addon_price_cents
                                )})`
                            )
                            .join(", ")}
                        </p>
                      ) : null}
                    </div>
                    <span className="font-mono text-sm font-semibold text-foreground">
                      {formatCurrencyCents(item.line_total_cents)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {order.customer_note ? (
            <div className="rounded-xl border border-border-warm bg-background px-4 py-3 text-xs">
              <span className="font-semibold text-foreground">Pickup note: </span>
              <span className="text-muted">{order.customer_note}</span>
            </div>
          ) : null}

          <div className="grid gap-6 border-t border-border-warm pt-5 md:grid-cols-2">
            {/* Payment summary */}
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                <Banknote className="h-4 w-4 text-accent" />
                Payment Details
              </div>
              <div className="rounded-xl border border-border-warm bg-background p-4 space-y-2 text-xs">
                <div className="flex justify-between text-muted">
                  <span>Payment method</span>
                  <span className="font-medium text-foreground">
                    Cash on Delivery (COD) / Store Pickup
                  </span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Payment status</span>
                  <span className="font-semibold text-foreground capitalize">
                    {payment?.status ?? order.payment_status}
                  </span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span className="font-mono">
                    {formatCurrencyCents(order.subtotal_cents)}
                  </span>
                </div>
                {order.discount_cents > 0 ? (
                  <div className="flex justify-between text-matcha">
                    <span>Discount</span>
                    <span className="font-mono">
                      -{formatCurrencyCents(order.discount_cents)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-border-warm pt-2 text-sm font-bold text-foreground">
                  <span>Total</span>
                  <span className="font-mono text-accent">
                    {formatCurrencyCents(order.total_cents)}
                  </span>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                <Clock className="h-4 w-4 text-accent" />
                Status Timeline
              </div>
              <div className="rounded-xl border border-border-warm bg-background p-4 space-y-3">
                {(timeline ?? []).map((ev) => (
                  <div key={ev.id} className="flex items-start justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-foreground">
                        {ORDER_STATUS_LABELS[ev.to_status as OrderStatus] ?? ev.to_status}
                      </p>
                      {ev.note ? <p className="text-muted">{ev.note}</p> : null}
                    </div>
                    <span className="font-mono text-[11px] text-muted shrink-0">
                      {new Date(ev.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function OrderDetailPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />}
      >
        <OrderDetailContent
          params={props.params}
          searchParams={props.searchParams}
        />
      </Suspense>
    </div>
  );
}
