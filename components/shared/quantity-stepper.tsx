"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  max,
  onChange,
  size = "md",
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  size?: "sm" | "md";
}) {
  const button = cn(
    "grid cursor-pointer place-items-center transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-35",
    size === "sm" ? "size-8" : "size-11",
  );
  return (
    <div className="inline-flex w-fit shrink-0 items-center overflow-hidden rounded-xl border bg-background" role="group" aria-label="Quantity">
      <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        <Minus className="size-3.5" />
      </button>
      <span className="min-w-9 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
