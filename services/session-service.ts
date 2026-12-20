/** Demo-only cart, wishlist and sign-in. There is no real authentication here. */
import { uid } from "@/lib/format";
import type { CartLine, ID } from "@/types";
import { database, sessionStore, withActivity } from "./store";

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

export const authService = {
  async login(identifier: string) {
    const value = identifier.trim().toLowerCase();
    const customer = database.getSnapshot().customers.find((c) => c.email === value || c.phone === value);
    if (!customer) throw new Error("No account found for that email or phone. Create one to continue.");
    if (customer.status === "blocked") throw new Error("This account is blocked. Please contact support.");
    sessionStore.update((s) => ({ ...s, customerId: customer.id }));
    return customer;
  },
  async register(input: { name: string; email: string; phone: string }) {
    const email = input.email.trim().toLowerCase();
    if (database.getSnapshot().customers.some((c) => c.email === email || c.phone === input.phone)) {
      throw new Error("An account with this email or phone already exists.");
    }
    const id = uid("c");
    database.update((db) =>
      withActivity(
        {
          ...db,
          customers: [
            ...db.customers,
            { id, name: input.name.trim(), email, phone: input.phone, city: "Dhaka", address: "", status: "active", joinedAt: new Date().toISOString() },
          ],
        },
        "customer",
        `${input.name} created an account`,
      ),
    );
    sessionStore.update((s) => ({ ...s, customerId: id }));
  },
  logout() {
    sessionStore.update((s) => ({ ...s, customerId: null }));
  },
};
