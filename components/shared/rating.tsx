import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn("size-3.5", n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "fill-muted text-border")}
        />
      ))}
    </span>
  );
}

export function RatingSummary({ rating, count, className }: { rating: number; count: number; className?: string }) {
  return (
    <span className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", className)}>
      <Stars value={rating} />
      {count ? `${rating.toFixed(1)} (${count})` : "No reviews yet"}
    </span>
  );
}
