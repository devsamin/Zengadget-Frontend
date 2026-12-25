"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCartMutations } from "@/hooks/queries/use-cart";
import { useWishlist, useWishlistMutations } from "@/hooks/queries/use-wishlist";
import { useAuth } from "@/hooks/use-auth";
import { setCartDrawer } from "@/hooks/use-cart-drawer";
import { getApiErrorMessage } from "@/lib/api/errors";
import type { ProductView } from "@/types";

/** Cart and wishlist write actions, wired to the API through TanStack mutations.
 * Components call these instead of the old local-store services. */
export function useShopActions() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const cart = useCartMutations();
  const wishlist = useWishlistMutations();
  const { ids } = useWishlist();

  const addToCart = async (product: ProductView, variantId: string | null = null, qty = 1): Promise<boolean> => {
    const chosen = variantId ?? product.variants.find((v) => v.stock > 0)?.id ?? null;
    try {
      await cart.add.mutateAsync({ productId: product.id, variantId: chosen, qty });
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

  return { addToCart, toggleWishlist, isWished };
}
