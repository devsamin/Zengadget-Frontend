"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useAuth } from "@/hooks/use-auth";
import { storefrontProducts, toProductViews } from "@/lib/catalog";
import { cartTotals, resolveCart } from "@/lib/cart";
import { database, sessionStore } from "@/services/store";
import type { Customer, DeliveryArea } from "@/types";

export function useDb() {
  return useSyncExternalStore(database.subscribe, database.getSnapshot, database.getServerSnapshot);
}

export function useSession() {
  return useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot, sessionStore.getServerSnapshot);
}

const noop = () => () => {};

/** False during server render and hydration; true once browser data is available. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/** Products as shoppers see them. */
export function useStoreProducts() {
  const db = useDb();
  return useMemo(() => storefrontProducts(db), [db]);
}

/** Every product, including drafts, for the admin. */
export function useAllProducts() {
  const db = useDb();
  return useMemo(() => toProductViews(db), [db]);
}

export function useCart(area: DeliveryArea = "inside") {
  const db = useDb();
  const session = useSession();
  return useMemo(() => {
    const lines = resolveCart(session.cart, db);
    return { lines, couponCode: session.couponCode, ...cartTotals(lines, db, session.couponCode, area) };
  }, [db, session, area]);
}

/**
 * The signed-in shopper, mapped from the real authenticated user to the `Customer`
 * shape the UI expects. Returns null when signed out.
 */
export function useCurrentCustomer(): Customer | null {
  const { user } = useAuth();
  return useMemo(() => {
    if (!user) return null;
    return {
      id: user.customerId ?? user.id,
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
      city: user.city ?? "",
      address: user.address ?? "",
      status: "active",
      joinedAt: user.joinedAt,
    };
  }, [user]);
}
