/** Shapes the admin forms submit. */
import type { Brand, Category, ID, Product } from "@/types";

export type ProductInput = Omit<Product, "id" | "createdAt" | "sold">;
export type CategoryInput = Omit<Category, "id"> & { id?: ID };
export type BrandInput = Omit<Brand, "id"> & { id?: ID };
