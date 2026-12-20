"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import type { ProductView } from "@/types";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, className, eager }: { products: ProductView[]; className?: string; eager?: boolean }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4", className)}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} eager={eager && i < 4} />
      ))}
    </div>
  );
}

/** Horizontally scrollable row with arrow controls. */
export function ProductRail({ products }: { products: ProductView[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  const arrow =
    "absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border bg-white text-ink shadow-lift transition hover:bg-brand md:grid md:opacity-0 md:group-hover/rail:opacity-100 md:focus-visible:opacity-100";

  return (
    <div className="group/rail relative">
      <div ref={ref} className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 py-2 sm:gap-4">
        {products.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[calc((100%-4rem)/5)]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      {products.length > 5 && (
        <>
          <button type="button" className={cn(arrow, "-left-4")} onClick={() => scroll(-1)} aria-label="Scroll left">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" className={cn(arrow, "-right-4")} onClick={() => scroll(1)} aria-label="Scroll right">
            <ChevronRight className="size-5" />
          </button>
        </>
      )}
    </div>
  );
}
