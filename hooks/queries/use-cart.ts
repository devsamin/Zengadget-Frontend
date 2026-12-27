"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { lineKey, useIsSelected } from "@/hooks/use-cart-selection";
import { getApiErrorMessage } from "@/lib/api/errors";
import { cartApi, type CartLineView, type CartState } from "@/services/api/cart";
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

/**
 * The part of the cart being bought now: the ticked lines, or a single one for "Buy now"
 * (`only`, a line key). Totals and coupon are the server's, for exactly those lines.
 */
export function useSelectedCart(area: DeliveryArea = "inside", only?: string | null) {
  const cart = useCart(area);
  const isSelected = useIsSelected();
  const isChosen = (l: CartLineView) => l.available > 0 && (only ? lineKey(l) === only : isSelected(l));
  const lines = cart.lines.filter(isChosen);
  const ids = lines.map((l) => l.id);
  const partial = lines.length > 0 && lines.length < cart.lines.length;

  const preview = useQuery({
    // The cart's own totals are in the key so any change to the cart asks for new ones.
    queryKey: cartKeys.preview(area, ids.join(), cart.subtotal, cart.itemCount, cart.couponCode),
    queryFn: () => cartApi.preview(ids, area),
    enabled: partial,
    staleTime: 0,
    placeholderData: keepPreviousData,
  });

  // Until the server answers, at least the subtotal of the ticked lines is certain.
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const estimate = { ...EMPTY, subtotal, total: subtotal, couponResult: cart.couponResult };
  const totals = !partial && lines.length ? cart : partial && preview.data ? preview.data : estimate;
  return {
    allLines: cart.lines,
    lines,
    isChosen,
    couponCode: cart.couponCode,
    couponResult: totals.couponResult,
    subtotal: totals.subtotal,
    discount: totals.discount,
    delivery: totals.delivery,
    total: totals.total,
    untilFreeDelivery: totals.untilFreeDelivery,
    isPending: cart.isPending,
    /** The totals shown are not final yet. */
    isUpdating: partial && (!preview.data || preview.isPlaceholderData),
  };
}

export type SelectedCart = ReturnType<typeof useSelectedCart>;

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
  const rollback = (error: unknown, ctx: { previous?: CartState } | undefined) => {
    if (ctx?.previous) setCart(ctx.previous);
    toast.error(getApiErrorMessage(error, "Could not update your cart."));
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
    onError: (error, _v, ctx) => rollback(error, ctx),
    onSuccess: setCart,
  });

  const remove = useMutation({
    mutationFn: ({ itemId }: { itemId: number }) => cartApi.remove(itemId, area),
    onMutate: ({ itemId }) => optimistic((c) => ({ ...c, lines: c.lines.filter((l) => l.id !== itemId) })),
    onError: (error, _v, ctx) => rollback(error, ctx),
    onSuccess: (data) => {
      setCart(data);
      toast.success("Removed from cart");
    },
  });

  const clear = useMutation({
    mutationFn: () => cartApi.clear(area),
    onSuccess: setCart,
  });

  const applyCoupon = useMutation({
    mutationFn: ({ code, itemIds }: { code: string; itemIds: number[] }) => cartApi.applyCoupon(code, itemIds, area),
    onSuccess: setCart,
  });

  const removeCoupon = useMutation({
    mutationFn: () => cartApi.removeCoupon(area),
    onSuccess: setCart,
  });

  return { add, setQty, remove, clear, applyCoupon, removeCoupon };
}
