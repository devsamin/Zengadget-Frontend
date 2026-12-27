"use client";

import { Check, Heart, ShoppingBag, Zap } from "lucide-react";
import { useState } from "react";
import { Price } from "@/components/shared/price";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { Button } from "@/components/ui/button";
import { LOW_STOCK_THRESHOLD } from "@/constants";
import { useBriefly } from "@/hooks/use-pending";
import { money } from "@/lib/format";
import { useShopActions } from "@/lib/shop-actions";
import { cn } from "@/lib/utils";
import type { ProductView } from "@/types";

export function StockBadge({ stock }: { stock: number }) {
  const tone = !stock ? "bg-destructive/10 text-destructive" : stock <= LOW_STOCK_THRESHOLD ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-700";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", tone)}>
      <span className="size-1.5 rounded-full bg-current" />
      {!stock ? "Out of stock" : stock <= LOW_STOCK_THRESHOLD ? `Only ${stock} left` : "In stock"}
    </span>
  );
}

/** Variant choice, quantity and buy actions. Shared by quick view and the product page. */
export function PurchasePanel({ product, onNavigate }: { product: ProductView; onNavigate?: () => void }) {
  const { addToCart, buyNow, toggleWishlist, isWished } = useShopActions();
  const [chosen, setChosen] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, showAdded] = useBriefly();

  const variant =
    product.variants.find((v) => v.id === chosen) ?? product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const delta = variant?.priceDelta ?? 0;
  const price = product.price + delta;
  const compareAt = product.compareAt ? product.compareAt + delta : null;
  const stock = variant ? variant.stock : product.stock;
  const quantity = Math.min(qty, Math.max(1, stock));
  const wished = isWished(product.id);

  const add = async () => {
    if (await addToCart(product, variant?.id ?? null, quantity)) showAdded();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Price price={price} compareAt={compareAt} size="lg" />
        {compareAt && (
          <span className="rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-ink">
            Save {money(compareAt - price)} · {product.discountPercent}% off
          </span>
        )}
      </div>
      <StockBadge stock={stock} />

      {product.variants.length > 0 && (
        <fieldset>
          <legend className="text-sm font-semibold">
            {product.variantLabel}: <span className="font-normal text-muted-foreground">{variant?.name}</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <label
                key={v.id}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition has-focus-visible:ring-3 has-focus-visible:ring-ring/40",
                  v.id === variant?.id ? "border-ink bg-ink text-white" : "hover:border-ink/40",
                  v.stock === 0 && "cursor-not-allowed text-muted-foreground line-through opacity-60",
                )}
              >
                <input
                  type="radio"
                  name={`variant-${product.id}`}
                  className="sr-only"
                  checked={v.id === variant?.id}
                  disabled={v.stock === 0}
                  onChange={() => setChosen(v.id)}
                />
                {v.id === variant?.id && <Check className="size-3.5 text-brand" />}
                {v.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <QuantityStepper value={quantity} max={Math.max(1, stock)} onChange={setQty} />
        <Button size="lg" variant="dark" className="min-w-40 flex-1" onClick={add} disabled={!stock}>
          {added ? <Check className="text-brand" /> : <ShoppingBag />} {added ? "Added to cart" : "Add to cart"}
        </Button>
        <Button
          variant="outline"
          size="icon-lg"
          onClick={() => toggleWishlist(product)}
          aria-pressed={wished}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={cn(wished && "fill-destructive text-destructive")} />
        </Button>
      </div>
      <Button
        size="lg"
        className="w-full"
        disabled={!stock}
        onClick={async () => {
          if (await buyNow(product, variant?.id ?? null, quantity)) onNavigate?.();
        }}
      >
        <Zap className="fill-current" /> Buy now
      </Button>
    </div>
  );
}
