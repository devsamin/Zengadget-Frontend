"use client";

import { Check, Eye, Heart, ShoppingBag, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Price } from "@/components/shared/price";
import { ProductImage } from "@/components/shared/product-image";
import { ActionButton } from "@/components/ui/button";
import { useBriefly } from "@/hooks/use-pending";
import { useShopActions } from "@/lib/shop-actions";
import { cn } from "@/lib/utils";
import type { ProductView } from "@/types";
import { QuickView } from "./quick-view";

export function ProductCard({ product, eager }: { product: ProductView; eager?: boolean }) {
  const { addToCart, toggleWishlist, isWished } = useShopActions();
  const [preview, setPreview] = useState(false);
  const [added, showAdded] = useBriefly();
  const wished = isWished(product.id);
  const soldOut = product.stock === 0;
  const href = `/products/${product.slug}`;
  const action =
    "grid size-9 cursor-pointer place-items-center rounded-full bg-white/95 text-ink shadow-card backdrop-blur transition hover:bg-brand";

  return (
    <article className="group relative flex h-full flex-col rounded-2xl border bg-card p-2 transition duration-300 hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-lift sm:p-2.5">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <Link href={href} aria-label={product.name} tabIndex={-1} className="absolute inset-0">
          <ProductImage src={product.images[0]} alt={product.name} priority={eager} className="transition duration-500 group-hover:scale-105" />
          {product.images[1] && (
            <ProductImage src={product.images[1]} alt="" className="opacity-0 transition duration-500 group-hover:opacity-100" />
          )}
        </Link>
        <div className="pointer-events-none absolute top-2 left-2 flex flex-col items-start gap-1">
          {soldOut ? (
            <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white">Sold out</span>
          ) : product.discountPercent > 0 ? (
            <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-ink">-{product.discountPercent}%</span>
          ) : null}
          {product.newArrival && !soldOut && (
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-ink shadow-card">New</span>
          )}
        </div>
        <div className="absolute top-2 right-2 flex flex-col gap-1.5">
          <ActionButton
            type="button"
            onClick={() => toggleWishlist(product)}
            className={action}
            aria-pressed={wished}
            aria-label={wished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          >
            <Heart className={cn("size-4", wished && "fill-destructive text-destructive")} />
          </ActionButton>
          <button
            type="button"
            onClick={() => setPreview(true)}
            className={cn(action, "transition-all lg:translate-x-12 lg:opacity-0 lg:group-focus-within:translate-x-0 lg:group-focus-within:opacity-100 lg:group-hover:translate-x-0 lg:group-hover:opacity-100")}
            aria-label={`Quick view ${product.name}`}
          >
            <Eye className="size-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-1 pt-3 pb-1">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="truncate font-medium">{product.brandName}</span>
          {product.reviewCount > 0 && (
            <span className="flex shrink-0 items-center gap-1" aria-label={`Rated ${product.rating.toFixed(1)} out of 5`}>
              <Star className="size-3 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
          )}
        </div>
        <h3 className="mt-1 text-sm leading-snug font-semibold">
          <Link href={href} className="line-clamp-2 min-h-[2.6em] hover:text-brand-ink">
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <Price price={product.price} compareAt={product.compareAt} className="flex-col gap-0 leading-tight" />
          <ActionButton
            type="button"
            disabled={soldOut}
            onClick={async () => {
              if (await addToCart(product)) showAdded();
            }}
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-ink text-white transition hover:bg-brand hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
            aria-label={`Add ${product.name} to cart`}
          >
            {added ? <Check className="size-4 text-brand" /> : <ShoppingBag className="size-4" />}
          </ActionButton>
        </div>
      </div>

      {preview && <QuickView product={product} onClose={() => setPreview(false)} />}
    </article>
  );
}
