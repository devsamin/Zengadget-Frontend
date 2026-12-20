"use client";

import { CheckCircle2, PackageSearch } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/shared/field";
import { EmptyState, PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCurrentCustomer, useDb, useHydrated, useSession } from "@/hooks/use-store";
import { formatDateTime } from "@/lib/format";
import { normalisePhone } from "@/lib/validate";
import { PageHeading } from "./listing-views";
import { OrderSummaryCard, OrderTimeline } from "./order-parts";

export function ConfirmationView({ id }: { id: string }) {
  const { orders } = useDb();
  const session = useSession();
  const customer = useCurrentCustomer();
  const hydrated = useHydrated();
  if (!hydrated) return <PageSkeleton />;

  // Only show details to the browser that placed it, or its signed-in owner.
  const order = orders.find((o) => o.id === id && (o.id === session.lastOrderId || o.customerId === customer?.id));
  if (!order) {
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
        <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">Thank you, {order.shipping.name.split(" ")[0]}!</h1>
        <p className="mt-2 text-sm">
          Your demo order <strong>{order.id}</strong> was placed on {formatDateTime(order.createdAt)}.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">No real order was sent and no money was charged.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button asChild variant="dark" size="lg">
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
  const { orders } = useDb();
  const [orderId, setOrderId] = useState(params.get("order") ?? "");
  const [phone, setPhone] = useState("");
  const [looked, setLooked] = useState<{ id: string; phone: string } | null>(null);

  const order = looked
    ? orders.find((o) => o.id.toLowerCase() === looked.id.toLowerCase() && normalisePhone(o.shipping.phone) === looked.phone)
    : undefined;

  return (
    <div className="container-page max-w-5xl py-8">
      <PageHeading title="Track your order" description="Enter your order number and the mobile number used at checkout." />
      <form
        className="grid gap-3 rounded-2xl border p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setLooked({ id: orderId.trim(), phone: normalisePhone(phone) });
        }}
      >
        <Field label="Order number">{(p) => <Input {...p} required placeholder="ZG-10500" value={orderId} onChange={(e) => setOrderId(e.target.value)} />}</Field>
        <Field label="Mobile number">{(p) => <Input {...p} required type="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
        <Button type="submit" size="lg" className="h-10">
          Track
        </Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">Try the demo customer: order ZG-10498 with 01711000000.</p>

      <div className="mt-6" aria-live="polite">
        {looked && !order && <EmptyState icon={PackageSearch} title="No matching order" description="Check the order number and phone, then try again." />}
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
