"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cartApi, type CartState } from "@/services/api/cart";
import type { DeliveryArea } from "@/types";
import { cartKeys } from "./keys";

const EMPTY: CartState = {
  lines: [],
  couponCode: "",
  couponResult: null,
  subtotal: 0,
  discount: 0,
  delivery: 0,
  total: 0,
  untilFreeDelivery: 0,
  itemCount: 0,
  area: "inside",
};

/** The cart for a delivery area, from the API. Returns an empty cart while loading so
 * the UI never sees undefined; totals and coupon are always server-authoritative. */
export function useCart(area: DeliveryArea = "inside") {
  const query = useQuery({
    queryKey: cartKeys.current(area),
    queryFn: () => cartApi.get(area),
    staleTime: 30 * 1000,
  });
  return { ...(query.data ?? EMPTY), isPending: query.isPending, isError: query.isError };
}

/** Cart mutations. Each server response is the authoritative cart, written straight into
 * the cache; quantity and removal also update optimistically for instant feedback. */
export function useCartMutations(area: DeliveryArea = "inside") {
  const queryClient = useQueryClient();
  const key = cartKeys.current(area);
  const setCart = (data: CartState) => queryClient.setQueryData(key, data);

  /** Patch the cached cart in place, keeping server totals until the next response. */
  const optimistic = async (update: (c: CartState) => CartState) => {
    await queryClient.cancelQueries({ queryKey: key });
    const previous = queryClient.getQueryData<CartState>(key);
    if (previous) setCart(update(previous));
    return { previous };
  };
  const rollback = (ctx: { previous?: CartState } | undefined) => {
    if (ctx?.previous) setCart(ctx.previous);
  };

  const add = useMutation({
    mutationFn: ({ productId, variantId, qty }: { productId: string; variantId: string | null; qty: number }) =>
      cartApi.add(productId, variantId, qty, area),
    onSuccess: setCart,
  });

  const setQty = useMutation({
    mutationFn: ({ itemId, qty }: { itemId: number; qty: number }) => cartApi.setQty(itemId, qty, area),
    onMutate: ({ itemId, qty }) =>
      optimistic((c) => ({
        ...c,
        lines: c.lines.map((l) => (l.id === itemId ? { ...l, qty, lineTotal: l.unitPrice * qty } : l)),
      })),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSuccess: setCart,
  });

  const remove = useMutation({
    mutationFn: ({ itemId }: { itemId: number }) => cartApi.remove(itemId, area),
    onMutate: ({ itemId }) => optimistic((c) => ({ ...c, lines: c.lines.filter((l) => l.id !== itemId) })),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSuccess: setCart,
  });

  const clear = useMutation({
    mutationFn: () => cartApi.clear(area),
    onSuccess: setCart,
  });

  const applyCoupon = useMutation({
    mutationFn: ({ code }: { code: string }) => cartApi.applyCoupon(code, area),
    onSuccess: setCart,
  });

  const removeCoupon = useMutation({
    mutationFn: () => cartApi.removeCoupon(area),
    onSuccess: setCart,
  });

  return { add, setQty, remove, clear, applyCoupon, removeCoupon };
}
