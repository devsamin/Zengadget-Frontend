"use client";

import { ArrowLeft, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { Confirm } from "@/components/shared/confirm-button";
import { Crumbs } from "@/components/shared/crumbs";
import { ProductImage } from "@/components/shared/product-image";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { EmptyState, PageSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useCart, useHydrated } from "@/hooks/use-store";
import { money } from "@/lib/format";
import { cartService } from "@/services/session-service";
import { CouponForm } from "./coupon-form";
import { FreeDeliveryBar } from "./free-delivery-bar";
import { PageHeading } from "./listing-views";
import { TotalRows } from "./order-parts";

export function CartView() {
  const hydrated = useHydrated();
  const cart = useCart();
  if (!hydrated) return <PageSkeleton />;

  return (
    <div className="container-page py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
      <PageHeading title="Shopping cart" />
      {!cart.lines.length ? (
        <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Browse the latest gadgets and deals." action={{ label: "Start shopping", href: "/products" }} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <section aria-label="Cart items">
            <ul className="divide-y rounded-2xl border">
              {cart.lines.map((line) => (
                <li key={line.key} className="flex gap-4 p-4">
                  <Link href={`/products/${line.product.slug}`} className="relative size-24 shrink-0 overflow-hidden rounded-xl border sm:size-28">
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
                      {line.qty > line.available && (
                        <p className="text-xs font-semibold text-destructive">Only {line.available} available. Please reduce the quantity.</p>
                      )}
                    </div>
                    <QuantityStepper size="sm" value={line.qty} max={line.available} onChange={(q) => cartService.setQty(line.productId, line.variantId, q)} />
                    <p className="w-24 font-extrabold tabular-nums sm:text-right">{money(line.unitPrice * line.qty)}</p>
                  </div>
                  <button type="button" onClick={() => cartService.remove(line.productId, line.variantId)} className="self-start p-1 text-muted-foreground hover:text-destructive" aria-label={`Remove ${line.product.name}`}>
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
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
                onConfirm={() => cartService.clear()}
              />
            </div>
          </section>
          <aside className="space-y-4 self-start rounded-2xl border p-5 lg:sticky lg:top-44">
            <h2 className="font-extrabold">Order summary</h2>
            <FreeDeliveryBar remaining={cart.untilFreeDelivery} subtotal={cart.subtotal} />
            <CouponForm subtotal={cart.subtotal} applied={cart.couponCode} result={cart.couponResult} />
            <TotalRows subtotal={cart.subtotal} discount={cart.discount} delivery={cart.delivery} total={cart.total} />
            <p className="text-xs text-muted-foreground">Delivery shown for inside Dhaka. It updates with your area at checkout.</p>
            <Button asChild size="lg" className="w-full">
              <Link href="/checkout">Proceed to checkout</Link>
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
