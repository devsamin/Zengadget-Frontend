"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { wishlistApi } from "@/services/api/wishlist";
import type { ProductViewWithSlugs } from "@/services/api/catalog";
import { wishlistKeys } from "./keys";

/** The signed-in shopper's wishlist. Disabled for guests (wishlist is auth-only server-side).
 * Returns the saved products plus a Set of their ids for quick membership checks. */
export function useWishlist() {
  const { isAuthenticated } = useAuth();
  const query = useQuery({
    queryKey: wishlistKeys.all,
    queryFn: () => wishlistApi.list(),
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
  const data = query.data;
  const ids = useMemo(() => new Set((data ?? []).map((p) => p.id)), [data]);
  return { products: data ?? [], ids, isPending: query.isPending && isAuthenticated, isError: query.isError };
}

export function useWishlistMutations() {
  const queryClient = useQueryClient();
  const key = wishlistKeys.all;
  const setList = (data: ProductViewWithSlugs[]) => queryClient.setQueryData(key, data);

  const add = useMutation({
    mutationFn: (productId: string) => wishlistApi.add(productId),
    onSuccess: setList,
  });

  const remove = useMutation({
    // DELETE returns 204; drop the product from the cached list without a refetch.
    mutationFn: (productId: string) => wishlistApi.remove(productId),
    onMutate: async (productId: string) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ProductViewWithSlugs[]>(key);
      if (previous) setList(previous.filter((p) => p.id !== productId));
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) setList(ctx.previous);
    },
  });

  return { add, remove };
}
