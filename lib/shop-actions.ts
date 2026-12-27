"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cartKeys } from "@/hooks/queries/keys";
import { useCartMutations } from "@/hooks/queries/use-cart";
import { useWishlist, useWishlistMutations } from "@/hooks/queries/use-wishlist";
import { useAuth } from "@/hooks/use-auth";
import { setCartDrawer } from "@/hooks/use-cart-drawer";
import { lineKey, setLinesSelected } from "@/hooks/use-cart-selection";
import { getApiErrorMessage } from "@/lib/api/errors";
import type { CartState } from "@/services/api/cart";
import type { ProductView } from "@/types";

/** Cart and wishlist write actions, wired to the API through TanStack mutations.
 * Components call these instead of the old local-store services. */
export function useShopActions() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const cart = useCartMutations();
  const wishlist = useWishlistMutations();
  const { ids } = useWishlist();

  const addToCart = async (product: ProductView, variantId: string | null = null, qty = 1): Promise<boolean> => {
    const chosen = variantId ?? product.variants.find((v) => v.stock > 0)?.id ?? null;
    try {
      await cart.add.mutateAsync({ productId: product.id, variantId: chosen, qty });
      setLinesSelected([{ productId: product.id, variantId: chosen }], true);
      toast.success("Added to cart", {
        description: product.name,
        action: { label: "View cart", onClick: () => setCartDrawer(true) },
      });
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not add that item."));
      return false;
    }
  };

  /** Checks out this product alone, in this quantity; anything else in the cart stays there. */
  const buyNow = async (product: ProductView, variantId: string | null, qty: number): Promise<boolean> => {
    const key = lineKey({ productId: product.id, variantId });
    const current = queryClient.getQueryData<CartState>(cartKeys.current("inside"));
    const existing = current?.lines.find((l) => lineKey(l) === key);
    try {
      if (!existing) await cart.add.mutateAsync({ productId: product.id, variantId, qty });
      else if (existing.qty !== qty) await cart.setQty.mutateAsync({ itemId: existing.id, qty });
    } catch (error) {
      // setQty reports its own failure.
      if (!existing) toast.error(getApiErrorMessage(error, "Could not start checkout."));
      return false;
    }
    router.push(`/checkout?item=${encodeURIComponent(key)}`);
    return true;
  };

  const toggleWishlist = async (product: { id: string; name: string }) => {
    if (!isAuthenticated) {
      toast.info("Sign in to save items", {
        description: "Your wishlist is kept with your account.",
        action: { label: "Sign in", onClick: () => router.push("/login") },
      });
      return;
    }
    const saved = ids.has(product.id);
    try {
      if (saved) {
        await wishlist.remove.mutateAsync(product.id);
        toast.success("Removed from wishlist", { description: product.name });
      } else {
        await wishlist.add.mutateAsync(product.id);
        toast.success("Saved to wishlist", { description: product.name });
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not update your wishlist."));
    }
  };

  /** Whether a product is in the signed-in shopper's wishlist (always false for guests). */
  const isWished = (productId: string) => ids.has(productId);

  return { addToCart, buyNow, toggleWishlist, isWished };
}
