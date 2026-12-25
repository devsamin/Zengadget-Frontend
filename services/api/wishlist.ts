import { apiRequest } from "@/lib/api/client";
import type { ApiProductCard } from "@/lib/api/catalog-types";
import { mapProduct, type ProductViewWithSlugs } from "./catalog";

/** Wishlist is auth-only on the backend. Each call returns the full list of saved products. */
export const wishlistApi = {
  async list(): Promise<ProductViewWithSlugs[]> {
    const data = await apiRequest<ApiProductCard[]>("/wishlist/");
    return data.map(mapProduct);
  },

  async add(productId: string): Promise<ProductViewWithSlugs[]> {
    const data = await apiRequest<ApiProductCard[]>("/wishlist/", {
      method: "POST",
      body: { productId: Number(productId) },
    });
    return data.map(mapProduct);
  },

  async remove(productId: string): Promise<void> {
    await apiRequest<void>(`/wishlist/${Number(productId)}/`, { method: "DELETE" });
  },
};
