"use client";

import { ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { FreeDeliveryBar } from "@/components/storefront/free-delivery-bar";
import { ProductImage } from "@/components/shared/product-image";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { setCartDrawer, useCartDrawer } from "@/hooks/use-cart-drawer";
import { useCart } from "@/hooks/use-store";
import { money } from "@/lib/format";
import { cartService } from "@/services/session-service";

export function CartDrawer() {
  const open = useCartDrawer();
  const { lines, subtotal, itemCount, untilFreeDelivery } = useCart();
  const close = () => setCartDrawer(false);

  return (
    <Sheet open={open} onOpenChange={setCartDrawer}>
      <SheetContent className="w-full gap-0 data-[side=right]:sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="text-lg font-bold">Your cart ({itemCount})</SheetTitle>
          <SheetDescription className="sr-only">Items currently in your shopping cart</SheetDescription>
        </SheetHeader>
        {!lines.length ? (
          <div className="p-4">
            <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Add something you love and it will show up here." />
            <Button asChild size="lg" className="mt-4 w-full">
              <Link href="/products" onClick={close}>
                Start shopping
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4">
              <FreeDeliveryBar remaining={untilFreeDelivery} subtotal={subtotal} className="mt-4" />
              <ul className="divide-y">
                {lines.map((line) => (
                  <li key={line.key} className="flex gap-3 py-4">
                    <Link href={`/products/${line.product.slug}`} onClick={close} className="relative size-20 shrink-0 overflow-hidden rounded-xl border">
                      <ProductImage src={line.product.images[0]} alt={line.product.name} sizes="80px" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold">{line.product.name}</p>
                      {line.variantName && <p className="text-xs text-muted-foreground">{line.variantName}</p>}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <QuantityStepper
                          size="sm"
                          value={line.qty}
                          max={line.available}
                          onChange={(q) => cartService.setQty(line.productId, line.variantId, q)}
                        />
                        <span className="text-sm font-bold tabular-nums">{money(line.unitPrice * line.qty)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => cartService.remove(line.productId, line.variantId)}
                      className="self-start p-1 text-muted-foreground transition hover:text-destructive"
                      aria-label={`Remove ${line.product.name}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <SheetFooter className="border-t">
              <div className="flex justify-between text-base font-bold">
                <span>Subtotal</span>
                <span className="tabular-nums">{money(subtotal)}</span>
              </div>
              <p className="text-xs text-muted-foreground">Delivery and coupons are calculated at checkout.</p>
              <Button asChild size="lg">
                <Link href="/checkout" onClick={close}>
                  Checkout
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/cart" onClick={close}>
                  View cart
                </Link>
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
