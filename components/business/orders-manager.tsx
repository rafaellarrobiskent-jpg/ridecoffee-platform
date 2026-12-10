"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banknote, CheckCircle2, MapPin, XCircle } from "lucide-react";
import {
  confirmCashPaymentAction,
  transitionOrderStatusAction,
} from "@/lib/actions/operations";
import { formatCurrencyCents } from "@/lib/validators/common";
import { type OrderStatus } from "@/lib/types/domain";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { OrderStatusBadge } from "@/components/ui/status-badge";

export type BusinessOrderItem = {
  id: string;
  product_name_snapshot: string;
  size_name_snapshot: string | null;
  sugar_level: string | null;
  ice_level: string | null;
  quantity: number;
  line_total_cents: number;
  addons: { addon_name_snapshot: string; addon_price_cents: number }[];
};

export type BusinessOrderRow = {
  id: string;
  order_number: string;
  status: OrderStatus;
  payment_status: string;
  total_cents: number;
  customer_note: string;
  created_at: string;
  customerName: string;
  customerLocation: string;
  items: BusinessOrderItem[];
};

export function OrdersManager({
  businessId,
  orders,
  canManageOrders,
  canConfirmPayments,
}: {
  businessId: string;
  orders: BusinessOrderRow[];
  canManageOrders: boolean;
  canConfirmPayments: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleTransition(
    orderId: string,
    nextStatus: "accepted" | "preparing" | "ready_for_pickup" | "cancelled",
    note = ""
  ) {
    setError(null);
    startTransition(async () => {
      const res = await transitionOrderStatusAction(
        businessId,
        orderId,
        nextStatus,
        note
      );
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  function handleConfirmCash(orderId: string) {
    setError(null);
    startTransition(async () => {
      const res = await confirmCashPaymentAction(
        businessId,
        orderId,
        "Cash payment received at counter"
      );
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-xs text-danger">
          {error}
        </div>
      ) : null}

      {orders.map((order) => (
        <Card key={order.id}>
          <CardContent className="space-y-4 p-5">
            <div className="flex flex-col gap-3 border-b border-border-warm pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-base font-bold text-foreground">
                    {order.order_number}
                  </span>
                  <OrderStatusBadge status={order.status} />
                  <span className="rounded-full border border-border-warm bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted">
                    {order.payment_status === "paid"
                      ? "Cash Paid"
                      : "COD / Store Pickup"}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  Customer: <strong className="text-foreground">{order.customerName}</strong>{" "}
                  • {new Date(order.created_at).toLocaleString()}
                </p>
                <p className="inline-flex items-center gap-1 text-xs text-muted">
                  <MapPin className="h-3.5 w-3.5 text-accent" />
                  Location:{" "}
                  <strong className="text-foreground">
                    {order.customerLocation || "Not provided"}
                  </strong>
                </p>
              </div>

              <p className="font-mono text-lg font-bold text-accent">
                {formatCurrencyCents(order.total_cents)}
              </p>
            </div>

            <div className="space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-border-warm/70 bg-background px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {item.quantity}x {item.product_name_snapshot}
                    </p>
                    <p className="text-muted">
                      {[
                        item.size_name_snapshot ? `Size: ${item.size_name_snapshot}` : null,
                        item.sugar_level ? `Sugar: ${item.sugar_level}` : null,
                        item.ice_level ? `Ice: ${item.ice_level}` : null,
                        item.addons.length > 0
                          ? `Add-ons: ${item.addons
                              .map((a) => a.addon_name_snapshot)
                              .join(", ")}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" • ") || "Standard"}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-foreground">
                    {formatCurrencyCents(item.line_total_cents)}
                  </span>
                </div>
              ))}
            </div>

            {order.customer_note ? (
              <p className="rounded-xl bg-accent-soft/50 px-3.5 py-2 text-xs text-foreground">
                <strong>Note:</strong> {order.customer_note}
              </p>
            ) : null}

            {order.status !== "completed" && order.status !== "cancelled" ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {canManageOrders && order.status === "pending" ? (
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() => handleTransition(order.id, "accepted")}
                  >
                    Accept Order
                  </Button>
                ) : null}
                {canManageOrders && order.status === "accepted" ? (
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() => handleTransition(order.id, "preparing")}
                  >
                    Start Preparing
                  </Button>
                ) : null}
                {canManageOrders && order.status === "preparing" ? (
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() => handleTransition(order.id, "ready_for_pickup")}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Ready for Pickup
                  </Button>
                ) : null}
                {canConfirmPayments && order.status === "ready_for_pickup" ? (
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() => handleConfirmCash(order.id)}
                    className="bg-matcha hover:bg-matcha/90"
                  >
                    <Banknote className="h-4 w-4" />
                    Confirm Cash Payment &amp; Complete
                  </Button>
                ) : null}
                {canManageOrders ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() =>
                      handleTransition(order.id, "cancelled", "Cancelled by shop")
                    }
                    className="text-danger border-danger/30 hover:bg-danger-soft"
                  >
                    <XCircle className="h-4 w-4" />
                    {order.status === "pending" ? "Reject" : "Cancel"}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
