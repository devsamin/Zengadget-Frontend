"use client";

import { ArrowLeft, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { PageLoader } from "@/components/shared/brand-loader";
import { Confirm } from "@/components/shared/confirm-button";
import { Crumbs } from "@/components/shared/crumbs";
import { ProductImage } from "@/components/shared/product-image";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useCartMutations, useSelectedCart } from "@/hooks/queries/use-cart";
import { run } from "@/lib/feedback";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CouponForm } from "./coupon-form";
import { FreeDeliveryBar } from "./free-delivery-bar";
import { LineSelect, SelectAll } from "./line-select";
import { PageHeading } from "./listing-views";
import { TotalRows } from "./order-parts";

export function CartView() {
  const cart = useSelectedCart();
  const { setQty, remove, clear } = useCartMutations();
  if (cart.isPending) return <PageLoader />;

  return (
    <div className="container-page py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
      <PageHeading title="Shopping cart" />
      {!cart.allLines.length ? (
        <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Browse the latest gadgets and deals." action={{ label: "Start shopping", href: "/products" }} />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section aria-label="Cart items">
            <div className="rounded-2xl border">
              <div className="border-b bg-muted/50 px-4 py-3">
                <SelectAll cart={cart} />
              </div>
              <ul className="divide-y">
                {cart.allLines.map((line) => (
                  <li key={line.key} className="flex gap-3 p-4 sm:gap-4">
                    <span className="self-center">
                      <LineSelect cart={cart} line={line} />
                    </span>
                    <Link href={`/products/${line.product.slug}`} className={cn("relative size-20 shrink-0 overflow-hidden rounded-xl border transition-opacity sm:size-28", !cart.isChosen(line) && "opacity-50")}>
                      <ProductImage src={line.product.images[0]} alt={line.product.name} sizes="112px" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
                      <div className="min-w-0 flex-1">
                        <Link href={`/products/${line.product.slug}`} className="line-clamp-2 text-sm font-bold hover:text-brand-ink">
                          {line.product.name}
                        </Link>
                        {line.variantName && (
                          <p className="text-xs text-muted-foreground">
                            {line.product.variantLabel}: {line.variantName}
                          </p>
                        )}
                        <p className="mt-1 text-sm tabular-nums">
                          {money(line.unitPrice)} {line.unitCompareAt && <del className="text-xs text-muted-foreground">{money(line.unitCompareAt)}</del>}
                        </p>
                        {!line.available ? (
                          <p className="text-xs font-semibold text-destructive">Out of stock right now</p>
                        ) : line.qty > line.available ? (
                          <p className="text-xs font-semibold text-destructive">Only {line.available} available. Please reduce the quantity.</p>
                        ) : (
                          !cart.isChosen(line) && <p className="text-xs font-semibold text-muted-foreground">Saved for later</p>
                        )}
                      </div>
                      <QuantityStepper size="sm" value={line.qty} max={line.available} onChange={(q) => setQty.mutate({ itemId: line.id, qty: q })} />
                      <p className="w-24 font-extrabold tabular-nums sm:text-right">{money(line.unitPrice * line.qty)}</p>
                    </div>
                    <button type="button" onClick={() => remove.mutate({ itemId: line.id })} className="self-start p-1 text-muted-foreground hover:text-destructive" aria-label={`Remove ${line.product.name}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-4 flex flex-wrap justify-between gap-2">
              <Button asChild variant="ghost">
                <Link href="/products">
                  <ArrowLeft /> Continue shopping
                </Link>
              </Button>
              <Confirm
                trigger={<Button variant="ghost">Clear cart</Button>}
                title="Clear your cart?"
                description="All items and the applied coupon will be removed."
                confirmLabel="Clear cart"
                onConfirm={() => run(() => clear.mutateAsync(), "Cart cleared")}
              />
            </div>
          </section>
          <aside className="space-y-4 self-start rounded-2xl border p-5 lg:sticky lg:top-44">
            <h2 className="font-extrabold">
              Order summary <span className="font-normal text-muted-foreground">({cart.lines.length} selected)</span>
            </h2>
            {cart.lines.length > 0 && !cart.isUpdating && <FreeDeliveryBar remaining={cart.untilFreeDelivery} subtotal={cart.subtotal} />}
            <CouponForm applied={cart.couponCode} result={cart.couponResult} itemIds={cart.lines.map((l) => l.id)} />
            <div className={cn("transition-opacity", cart.isUpdating && "opacity-50")} aria-busy={cart.isUpdating}>
              <TotalRows subtotal={cart.subtotal} discount={cart.discount} delivery={cart.delivery} total={cart.total} />
            </div>
            <p className="text-xs text-muted-foreground">Delivery shown for inside Dhaka. It updates with your area at checkout.</p>
            {cart.lines.length ? (
              <Button asChild size="lg" className="w-full">
                <Link href="/checkout">
                  Checkout {cart.lines.length} {cart.lines.length === 1 ? "item" : "items"}
                </Link>
              </Button>
            ) : (
              <Button size="lg" className="w-full" disabled>
                Select items to check out
              </Button>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
