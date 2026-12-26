"use client";

import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, PackageSearch } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageLoader } from "@/components/shared/brand-loader";
import { Field } from "@/components/shared/field";
import { EmptyState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOrder, usePaymentStatus } from "@/hooks/queries/use-orders";
import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/format";
import { clearPlacedOrder, getPlacedOrder } from "@/lib/placed-order";
import { normalisePhone } from "@/lib/validate";
import { ordersApi, type OrderView } from "@/services/api/orders";
import { paymentsApi } from "@/services/api/payments";
import { PageHeading } from "./listing-views";
import { OrderSummaryCard, OrderTimeline } from "./order-parts";

function RetryPayment({ order, phone }: { order: OrderView; phone: string }) {
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    try {
      const payment = await paymentsApi.initSslcommerz(order.id, phone || undefined);
      if (payment.redirectUrl) window.location.href = payment.redirectUrl;
      else {
        setBusy(false);
        // Gateway still unreachable (e.g. SSLCommerz not configured on the backend).
        toast.warning(payment.message || "Payment could not start. Please try again later.");
      }
    } catch (error) {
      setBusy(false);
      toast.error(getApiErrorMessage(error, "Payment could not start."));
    }
  };
  return (
    <Button onClick={retry} disabled={busy} size="lg" variant="dark">
      {busy ? "Starting payment…" : "Complete payment"}
    </Button>
  );
}

export function ConfirmationView({ id }: { id: string }) {
  const { isAuthenticated } = useAuth();
  const placed = getPlacedOrder(id);
  // Signed-in shoppers can reload their own order; guests rely on the placed-order handoff.
  const fallback = useOrder(id, isAuthenticated && !placed);
  const order = placed?.order ?? fallback.data;
  const phone = placed?.phone ?? "";

  // Keep the handoff for this render, then clear it so it doesn't leak to the next order.
  useEffect(() => () => clearPlacedOrder(), []);

  const isOnlineUnpaid = Boolean(order && order.paymentMethod !== "cod" && !order.paid);
  const status = usePaymentStatus(id, phone, isOnlineUnpaid);
  const paid = status.data?.paid ?? order?.paid ?? false;

  if (!order) {
    if (isAuthenticated && fallback.isPending) return <PageLoader />;
    return (
      <div className="container-page py-10">
        <EmptyState icon={PackageSearch} title="Order details unavailable" description="Look it up with your order number and phone." action={{ label: "Track an order", href: "/track-order" }} />
      </div>
    );
  }

  return (
    <div className="container-page max-w-5xl py-8">
      <div className="rounded-3xl bg-brand-soft px-6 py-10 text-center">
        <CheckCircle2 className="mx-auto size-14 text-brand-ink" />
        <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">Thank you, {order.shipping.name.split(" ")[0] || "shopper"}!</h1>
        <p className="mt-2 text-sm">
          Your order <strong>{order.id}</strong> was placed on {formatDateTime(order.createdAt)}.
        </p>
        {order.paymentMethod === "cod" ? (
          <p className="mt-1 text-xs text-muted-foreground">Pay cash when your order is delivered. We&apos;ll confirm by phone.</p>
        ) : paid ? (
          <p className="mt-1 text-xs font-semibold text-emerald-700">Payment received. Thank you!</p>
        ) : (
          <p className="mt-1 text-xs text-muted-foreground">Your order is saved and awaiting payment.</p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {isOnlineUnpaid && !paid && <RetryPayment order={order} phone={phone} />}
          <Button asChild variant={isOnlineUnpaid && !paid ? "outline" : "dark"} size="lg">
            <Link href={`/track-order?order=${order.id}`}>Track order</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/products">Continue shopping</Link>
          </Button>
        </div>
      </div>
      <div className="mt-6">
        <OrderSummaryCard order={order} />
      </div>
    </div>
  );
}

export function TrackOrderView() {
  const params = useSearchParams();
  const [orderId, setOrderId] = useState(params.get("order") ?? "");
  const [phone, setPhone] = useState("");

  const track = useMutation({
    mutationFn: ({ number, phoneNumber }: { number: string; phoneNumber: string }) => ordersApi.track(number, phoneNumber),
  });
  const order = track.data;

  return (
    <div className="container-page max-w-5xl py-8">
      <PageHeading title="Track your order" description="Enter your order number and the mobile number used at checkout." />
      <form
        className="grid gap-3 rounded-2xl border p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          track.mutate({ number: orderId.trim(), phoneNumber: normalisePhone(phone) });
        }}
      >
        <Field label="Order number">{(p) => <Input {...p} required placeholder="ZG-10500" value={orderId} onChange={(e) => setOrderId(e.target.value)} />}</Field>
        <Field label="Mobile number">{(p) => <Input {...p} required type="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
        <Button type="submit" size="lg" className="h-10" disabled={track.isPending}>
          {track.isPending ? "Tracking…" : "Track"}
        </Button>
      </form>

      <div className="mt-6" aria-live="polite">
        {track.isError && (
          <EmptyState icon={PackageSearch} title="No matching order" description="Check the order number and phone, then try again." />
        )}
        {order && (
          <div className="space-y-4">
            <div className="rounded-2xl border p-5">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-extrabold">Order {order.id}</h2>
                <StatusBadge status={order.status} />
              </div>
              <OrderTimeline order={order} />
            </div>
            <OrderSummaryCard order={order} />
          </div>
        )}
      </div>
    </div>
  );
}
