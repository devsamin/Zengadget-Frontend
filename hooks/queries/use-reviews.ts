"use client";

import { useQuery } from "@tanstack/react-query";
import { reviewsApi } from "@/services/api/reviews";

export const reviewKeys = {
  all: ["reviews"] as const,
  list: (slug: string, page: number) => [...reviewKeys.all, slug, page] as const,
};

export function useProductReviews(slug: string, page = 1) {
  return useQuery({
    queryKey: reviewKeys.list(slug, page),
    queryFn: () => reviewsApi.list(slug, page),
    staleTime: 2 * 60 * 1000,
  });
}
