"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProductImage } from "@/components/shared/product-image";
import { RatingSummary } from "@/components/shared/rating";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { ProductView } from "@/types";
import { PurchasePanel } from "./purchase-panel";

export function QuickView({ product, onClose }: { product: ProductView; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-5 sm:max-w-3xl">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <div className="relative aspect-square overflow-hidden rounded-xl border">
              <ProductImage src={product.images[index]} alt={product.name} sizes="(max-width: 640px) 90vw, 360px" />
            </div>
            <div className="mt-2 flex gap-2">
              {product.images.map((src, i) => (
                <button
                  key={src.slice(0, 80) + i}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={cn("relative size-14 cursor-pointer overflow-hidden rounded-lg border-2", i === index ? "border-ink" : "border-transparent")}
                  aria-label={`Show image ${i + 1}`}
                >
                  <ProductImage src={src} alt="" sizes="56px" />
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-xs font-semibold text-brand-ink">{product.brandName}</p>
            <DialogTitle className="pr-6 text-xl leading-snug font-bold">{product.name}</DialogTitle>
            <RatingSummary rating={product.rating} count={product.reviewCount} />
            <DialogDescription>{product.shortDescription}</DialogDescription>
            <PurchasePanel product={product} onNavigate={onClose} />
            <Link href={`/products/${product.slug}`} onClick={onClose} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
              View full details <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
