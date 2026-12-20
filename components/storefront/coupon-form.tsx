"use client";

import { Tag, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDb } from "@/hooks/use-store";
import { evaluateCoupon } from "@/lib/cart";
import { cartService } from "@/services/session-service";

export function CouponForm({ subtotal, applied, result }: { subtotal: number; applied: string; result: { ok: boolean; message: string } | null }) {
  const { coupons } = useDb();
  const [code, setCode] = useState("");

  if (applied && result) {
    return (
      <div className={`flex items-start justify-between gap-2 rounded-xl p-3 text-xs font-semibold ${result.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
        <span className="flex gap-2">
          <Tag className="size-4 shrink-0" /> {result.message}
        </span>
        <button type="button" onClick={() => cartService.setCoupon("")} className="cursor-pointer" aria-label="Remove coupon">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  const apply = () => {
    const value = code.trim().toUpperCase();
    if (!value) return;
    const check = evaluateCoupon(coupons.find((c) => c.code === value), subtotal);
    if (!check.ok) return void toast.error(check.message);
    cartService.setCoupon(value);
    setCode("");
    toast.success(check.message);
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
      <Button type="button" variant="outline" className="h-10" onClick={apply}>
        Apply
      </Button>
    </div>
  );
}
