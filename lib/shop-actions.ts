"use client";

import { toast } from "sonner";
import { setCartDrawer } from "@/hooks/use-cart-drawer";
import { cartService, wishlistService } from "@/services/session-service";
import type { ProductView } from "@/types";

export function addToCart(product: ProductView, variantId: string | null = null, qty = 1) {
  try {
    cartService.add(product.id, variantId ?? product.variants.find((v) => v.stock > 0)?.id ?? null, qty);
    toast.success("Added to cart", {
      description: product.name,
      action: { label: "View cart", onClick: () => setCartDrawer(true) },
    });
    return true;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Could not add that item.");
    return false;
  }
}

export function toggleWishlist(product: { id: string; name: string }) {
  const saved = wishlistService.toggle(product.id);
  toast.success(saved ? "Saved to wishlist" : "Removed from wishlist", { description: product.name });
}
