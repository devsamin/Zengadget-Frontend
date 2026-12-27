import { Check, X } from "lucide-react";
import { ProductImage } from "@/components/shared/product-image";
import { ORDER_FLOW, PAYMENT_LABELS } from "@/constants";
import { formatDateTime, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Order } from "@/types";

export function OrderTimeline({ order }: { order: Order }) {
  if (order.status === "Cancelled" || order.status === "Returned") {
    const event = [...order.history].reverse().find((h) => h.status === order.status);
    return (
      <p className="flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-800">
        <X className="size-5" /> This order was {order.status.toLowerCase()}
        {event && ` on ${formatDateTime(event.at)}`}.
      </p>
    );
  }
  const reached = ORDER_FLOW.indexOf(order.status);
  return (
    <ol className="flex flex-col gap-4 sm:flex-row sm:gap-0">
      {ORDER_FLOW.map((step, i) => {
        const done = i <= reached;
        const event = [...order.history].reverse().find((h) => h.status === step);
        return (
          <li key={step} className="relative flex flex-1 items-center gap-3 sm:flex-col sm:gap-2 sm:text-center" aria-current={i === reached ? "step" : undefined}>
            {/* Runs between two circles: each end stops 6px short of the 16px-radius circle. */}
            {i > 0 && <span className={cn("absolute top-[15px] right-[calc(50%+1.375rem)] left-[calc(-50%+1.375rem)] hidden h-0.5 rounded-full sm:block", done ? "bg-brand" : "bg-border")} />}
            <span className={cn("relative grid size-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold", done ? "border-brand bg-brand text-ink" : "bg-background text-muted-foreground")}>
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <span>
              <span className={cn("block text-sm font-semibold", !done && "text-muted-foreground")}>{step}</span>
              {done && event && <span className="block text-xs text-muted-foreground">{formatDateTime(event.at)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderItems({ order }: { order: Order }) {
  return (
    <ul className="divide-y">
      {order.items.map((item) => (
        <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-3 py-3">
          <span className="relative size-14 shrink-0 overflow-hidden rounded-lg border">
            <ProductImage src={item.image} alt="" sizes="56px" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-sm font-semibold">{item.name}</span>
            <span className="text-xs text-muted-foreground">
              {item.variantName && `${item.variantName} · `}
              {money(item.price)} × {item.qty}
            </span>
          </span>
          <span className="text-sm font-bold tabular-nums">{money(item.price * item.qty)}</span>
        </li>
      ))}
    </ul>
  );
}

export function TotalRows({ subtotal, discount, delivery, total, couponCode }: { subtotal: number; discount: number; delivery: number; total: number; couponCode?: string }) {
  return (
    <dl className="space-y-2 text-sm tabular-nums">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd className="font-semibold">{money(subtotal)}</dd>
      </div>
      {discount > 0 && (
        <div className="flex justify-between text-emerald-700">
          <dt>Discount{couponCode && ` (${couponCode})`}</dt>
          <dd className="font-semibold">−{money(discount)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Delivery</dt>
        <dd className="font-semibold">{delivery ? money(delivery) : "Free"}</dd>
      </div>
      <div className="flex justify-between border-t pt-3 text-base">
        <dt className="font-bold">Total</dt>
        <dd className="font-extrabold">{money(total)}</dd>
      </div>
    </dl>
  );
}

export function OrderSummaryCard({ order }: { order: Order }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <section className="rounded-2xl border p-5">
        <h2 className="font-bold">Items</h2>
        <OrderItems order={order} />
        <div className="border-t pt-4">
          <TotalRows {...order} />
        </div>
      </section>
      <section className="space-y-4 self-start rounded-2xl border p-5 text-sm">
        <div>
          <h2 className="font-bold">Delivery to</h2>
          <p className="mt-1 text-muted-foreground">
            {order.shipping.name}
            <br />
            {order.shipping.phone}
            <br />
            {order.shipping.address}, {order.shipping.city}
          </p>
        </div>
        <div>
          <h2 className="font-bold">Payment</h2>
          <p className="mt-1 text-muted-foreground">
            {PAYMENT_LABELS[order.paymentMethod]} · {order.paid ? "Paid" : "Not paid yet"}
          </p>
        </div>
      </section>
    </div>
  );
}
