import { categoryFamily } from "@/lib/catalog";
import { slugify, uid } from "@/lib/format";
import type { Brand, Category, ID, Product } from "@/types";
import { database, upsert, withActivity } from "./store";

export type ProductInput = Omit<Product, "id" | "createdAt" | "sold"> & { id?: ID };
export type CategoryInput = Omit<Category, "id"> & { id?: ID };
export type BrandInput = Omit<Brand, "id"> & { id?: ID };

function uniqueSlug(desired: string, taken: { id: ID; slug: string }[], selfId?: ID) {
  const base = slugify(desired) || "item";
  let slug = base;
  for (let n = 2; taken.some((t) => t.slug === slug && t.id !== selfId); n++) slug = `${base}-${n}`;
  return slug;
}

export const productService = {
  async save(input: ProductInput): Promise<Product> {
    const db = database.getSnapshot();
    const existing = db.products.find((p) => p.id === input.id);
    if (db.products.some((p) => p.sku.toLowerCase() === input.sku.toLowerCase() && p.id !== input.id)) {
      throw new Error(`Another product already uses the SKU ${input.sku}.`);
    }
    const stock = input.variants.length ? input.variants.reduce((s, v) => s + v.stock, 0) : input.stock;
    const product: Product = {
      ...input,
      id: existing?.id ?? uid("p"),
      slug: uniqueSlug(input.slug || input.name, db.products, existing?.id),
      stock,
      sold: existing?.sold ?? 0,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    database.update((current) => {
      let next = { ...current, products: upsert(current.products, product) };
      const change = stock - (existing?.stock ?? 0);
      if (change !== 0) {
        next.inventoryLog = [
          {
            id: uid("il"),
            productId: product.id,
            variantId: null,
            change,
            stockAfter: stock,
            reason: existing ? "Edited in product form" : "Opening stock",
            createdAt: new Date().toISOString(),
          },
          ...next.inventoryLog,
        ];
      }
      next = withActivity(next, "product", `${product.name} was ${existing ? "updated" : "added"}`);
      return next;
    });
    return product;
  },

  async patch(id: ID, changes: Partial<Product>) {
    database.update((db) => ({ ...db, products: db.products.map((p) => (p.id === id ? { ...p, ...changes } : p)) }));
  },

  async remove(id: ID) {
    database.update((db) => {
      const product = db.products.find((p) => p.id === id);
      const next = {
        ...db,
        products: db.products.filter((p) => p.id !== id),
        reviews: db.reviews.filter((r) => r.productId !== id),
        flashSale: { ...db.flashSale, items: db.flashSale.items.filter((i) => i.productId !== id) },
      };
      return withActivity(next, "product", `${product?.name ?? "A product"} was deleted`);
    });
  },
};

export const categoryService = {
  async save(input: CategoryInput) {
    const db = database.getSnapshot();
    const id = input.id ?? uid("cat");
    if (input.parentId && categoryFamily(db.categories, id).includes(input.parentId)) {
      throw new Error("A category cannot sit inside itself or its own sub-category.");
    }
    const category: Category = { ...input, id, slug: uniqueSlug(input.slug || input.name, db.categories, id) };
    database.update((current) => {
      const exists = current.categories.some((c) => c.id === id);
      return {
        ...current,
        categories: exists ? current.categories.map((c) => (c.id === id ? category : c)) : [...current.categories, category],
      };
    });
    return category;
  },

  async remove(id: ID) {
    const db = database.getSnapshot();
    const used = db.products.filter((p) => p.categoryId === id).length;
    if (used) throw new Error(`Move or delete the ${used} product(s) in this category first.`);
    if (db.categories.some((c) => c.parentId === id)) throw new Error("Delete or move its sub-categories first.");
    database.update((current) => ({
      ...current,
      categories: current.categories.filter((c) => c.id !== id),
      content: {
        ...current.content,
        homeSections: current.content.homeSections.filter((s) => s.categoryId !== id),
      },
      discounts: current.discounts.filter((d) => d.targetId !== id),
    }));
  },
};

export const brandService = {
  async save(input: BrandInput) {
    const db = database.getSnapshot();
    const id = input.id ?? uid("br");
    const brand: Brand = { ...input, id, slug: uniqueSlug(input.slug || input.name, db.brands, id) };
    database.update((current) => ({ ...current, brands: upsert(current.brands, brand) }));
    return brand;
  },

  async remove(id: ID) {
    const used = database.getSnapshot().products.filter((p) => p.brandId === id).length;
    if (used) throw new Error(`Reassign or delete the ${used} product(s) from this brand first.`);
    database.update((db) => ({
      ...db,
      brands: db.brands.filter((b) => b.id !== id),
      discounts: db.discounts.filter((d) => d.targetId !== id),
    }));
  },
};
