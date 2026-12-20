import { PartyPopper, Truck } from "lucide-react";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

export function FreeDeliveryBar({ remaining, subtotal, className }: { remaining: number; subtotal: number; className?: string }) {
  const progress = remaining ? Math.round((subtotal / (subtotal + remaining)) * 100) : 100;
  return (
    <div className={cn("rounded-xl bg-brand-soft p-3", className)}>
      <p className="flex items-center gap-2 text-xs font-semibold text-brand-ink">
        {remaining ? <Truck className="size-4" /> : <PartyPopper className="size-4" />}
        {remaining ? `Add ${money(remaining)} more for free delivery` : "You have unlocked free delivery"}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
        <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
