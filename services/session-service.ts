/** Local cart & wishlist session (Phase 3 moves these to the API). Auth is real. */
import type { CartLine, ID } from "@/types";
import { authApi } from "./api/auth";
import { database, sessionStore } from "./store";

const sameLine = (a: CartLine, productId: ID, variantId: ID | null) => a.productId === productId && a.variantId === variantId;

function stockFor(productId: ID, variantId: ID | null) {
  const product = database.getSnapshot().products.find((p) => p.id === productId);
  if (!product) return 0;
  return product.variants.find((v) => v.id === variantId)?.stock ?? product.stock;
}

export const cartService = {
  add(productId: ID, variantId: ID | null, qty = 1) {
    const stock = stockFor(productId, variantId);
    if (stock <= 0) throw new Error("This item is out of stock.");
    const current = sessionStore.getSnapshot().cart.find((l) => sameLine(l, productId, variantId))?.qty ?? 0;
    if (current >= stock) throw new Error(`You already have all ${stock} available in your cart.`);
    const nextQty = Math.min(stock, current + qty);
    sessionStore.update((s) => ({
      ...s,
      cart: current
        ? s.cart.map((l) => (sameLine(l, productId, variantId) ? { ...l, qty: nextQty } : l))
        : [...s.cart, { productId, variantId, qty: nextQty }],
    }));
  },
  setQty(productId: ID, variantId: ID | null, qty: number) {
    const next = Math.max(1, Math.min(qty, Math.max(1, stockFor(productId, variantId))));
    sessionStore.update((s) => ({
      ...s,
      cart: s.cart.map((l) => (sameLine(l, productId, variantId) ? { ...l, qty: next } : l)),
    }));
  },
  remove(productId: ID, variantId: ID | null) {
    sessionStore.update((s) => ({ ...s, cart: s.cart.filter((l) => !sameLine(l, productId, variantId)) }));
  },
  clear() {
    sessionStore.update((s) => ({ ...s, cart: [], couponCode: "" }));
  },
  setCoupon(code: string) {
    sessionStore.update((s) => ({ ...s, couponCode: code.trim().toUpperCase() }));
  },
};

export const wishlistService = {
  /** Returns true when the product ends up in the wishlist. */
  toggle(productId: ID) {
    const saved = sessionStore.getSnapshot().wishlist.includes(productId);
    sessionStore.update((s) => ({
      ...s,
      wishlist: saved ? s.wishlist.filter((id) => id !== productId) : [...s.wishlist, productId],
    }));
    return !saved;
  },
};

/**
 * Thin bridge to the real auth API for call sites that only need to sign out
 * (e.g. the account sidebar). Login/register/verification run through the richer
 * `authApi` + `useAuth` flow in the auth views, which also updates the cached user.
 */
export const authService = {
  async logout() {
    await authApi.logout();
    // Clear local cart/wishlist session so the next guest starts fresh.
    sessionStore.update((s) => ({ ...s, cart: [], wishlist: [], couponCode: "" }));
  },
};
