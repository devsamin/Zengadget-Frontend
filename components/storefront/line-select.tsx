"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { setLinesSelected } from "@/hooks/use-cart-selection";
import type { SelectedCart } from "@/hooks/queries/use-cart";
import type { CartLineView } from "@/services/api/cart";

const BOX = "size-5 rounded-[6px] bg-background";

/** Tick a line to buy it now; untick it to leave it in the cart. */
export function LineSelect({ cart, line }: { cart: SelectedCart; line: CartLineView }) {
  return (
    <Checkbox
      className={BOX}
      checked={cart.isChosen(line)}
      disabled={!line.available}
      onCheckedChange={(on) => setLinesSelected([line], on === true)}
      aria-label={`Buy ${line.product.name} now`}
    />
  );
}

export function SelectAll({ cart }: { cart: SelectedCart }) {
  const buyable = cart.allLines.filter((l) => l.available > 0);
  const chosen = cart.lines.length;
  return (
    <label className="flex w-fit cursor-pointer items-center gap-3 text-sm font-semibold">
      <Checkbox
        className={BOX}
        checked={chosen > 0 && chosen === buyable.length ? true : chosen > 0 ? "indeterminate" : false}
        disabled={!buyable.length}
        onCheckedChange={(on) => setLinesSelected(buyable, on === true)}
      />
      Select all
      <span className="font-normal text-muted-foreground" aria-live="polite">
        {chosen} of {cart.allLines.length} selected
      </span>
    </label>
  );
}
