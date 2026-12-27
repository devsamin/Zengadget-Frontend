import type { ProductListParams } from "@/services/api/catalog";

/** Centralised query keys so mutations can invalidate precisely. */
export const catalogKeys = {
  all: ["catalog"] as const,
  products: () => [...catalogKeys.all, "products"] as const,
  productList: (params: ProductListParams) => [...catalogKeys.products(), "list", params] as const,
  product: (slug: string) => [...catalogKeys.products(), "detail", slug] as const,
  related: (slug: string) => [...catalogKeys.products(), "related", slug] as const,
  suggest: (q: string) => [...catalogKeys.products(), "suggest", q] as const,
  categories: () => [...catalogKeys.all, "categories"] as const,
  brands: () => [...catalogKeys.all, "brands"] as const,
};

export const homeKeys = {
  all: ["home"] as const,
  page: () => [...homeKeys.all, "page"] as const,
  settings: () => [...homeKeys.all, "settings"] as const,
};

export const cartKeys = {
  all: ["cart"] as const,
  current: (area: string) => [...cartKeys.all, area] as const,
  preview: (area: string, ...of: unknown[]) => [...cartKeys.all, area, "preview", ...of] as const,
};

export const wishlistKeys = {
  all: ["wishlist"] as const,
};

export const orderKeys = {
  all: ["orders"] as const,
  list: (page: number) => [...orderKeys.all, "list", page] as const,
  detail: (number: string) => [...orderKeys.all, "detail", number] as const,
  paymentStatus: (number: string) => [...orderKeys.all, "payment-status", number] as const,
};
