"use client";

import { Tag, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ActionButton, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCartMutations } from "@/hooks/queries/use-cart";
import { getApiErrorMessage } from "@/lib/api/errors";
import { run } from "@/lib/feedback";

export function CouponForm({
  applied,
  result,
  itemIds,
}: {
  applied: string;
  result: { ok: boolean; message: string } | null;
  /** The cart lines being bought now. */
  itemIds: number[];
}) {
  const { applyCoupon, removeCoupon } = useCartMutations();
  const [code, setCode] = useState("");

  if (applied && result) {
    return (
      <div className={`flex items-start justify-between gap-2 rounded-xl p-3 text-xs font-semibold ${result.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
        <span className="flex gap-2">
          <Tag className="size-4 shrink-0" /> {result.message}
        </span>
        <ActionButton type="button" onClick={() => run(() => removeCoupon.mutateAsync(), "Coupon removed")} className="cursor-pointer" aria-label="Remove coupon">
          <X className="size-4" />
        </ActionButton>
      </div>
    );
  }

  const apply = async () => {
    const value = code.trim().toUpperCase();
    if (!value || applyCoupon.isPending) return;
    if (!itemIds.length) return void toast.info("Select the items you want to buy first.");
    try {
      // The server refuses a coupon that does not fit; the saving then shows in the totals.
      await applyCoupon.mutateAsync({ code: value, itemIds });
      toast.success(`Coupon ${value} applied`);
      setCode("");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "That coupon could not be applied."));
    }
  };

  // Not a <form>: checkout renders this inside its own form, and forms cannot nest.
  return (
    <div className="flex gap-2">
      <Input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          apply();
        }}
        placeholder="Coupon code (try BIJOY5)"
        aria-label="Coupon code"
        className="uppercase placeholder:normal-case"
      />
      <Button type="button" variant="outline" className="h-10" onClick={apply} loading={applyCoupon.isPending}>
        Apply
      </Button>
    </div>
  );
}
