"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { catalogApi, type ProductListParams } from "@/services/api/catalog";
import { catalogKeys } from "./keys";

/** Product listing with server-side filter/sort/pagination. Keeps the previous page
 * visible while the next loads so pagination and filter changes don't flash a skeleton. */
export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: catalogKeys.productList(params),
    queryFn: () => catalogApi.products(params),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: catalogKeys.product(slug),
    queryFn: () => catalogApi.product(slug),
    staleTime: 60 * 1000,
  });
}

export function useRelatedProducts(slug: string) {
  return useQuery({
    queryKey: catalogKeys.related(slug),
    queryFn: () => catalogApi.related(slug),
    staleTime: 5 * 60 * 1000,
  });
}

/** Autocomplete suggestions; only runs for queries of 2+ characters. */
export function useProductSuggestions(q: string) {
  return useQuery({
    queryKey: catalogKeys.suggest(q),
    queryFn: () => catalogApi.suggest(q),
    enabled: q.trim().length >= 2,
    staleTime: 60 * 1000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: catalogKeys.categories(),
    queryFn: () => catalogApi.categories(),
    staleTime: 10 * 60 * 1000,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: catalogKeys.brands(),
    queryFn: () => catalogApi.brands(),
    staleTime: 10 * 60 * 1000,
  });
}
