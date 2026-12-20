import type { Category, Database, ID, Product, ProductQuery, ProductView } from "@/types";

/** A category id together with all of its descendants. */
export function categoryFamily(categories: Category[], id: ID): ID[] {
  const children = categories.filter((c) => c.parentId === id);
  return [id, ...children.flatMap((c) => categoryFamily(categories, c.id))];
}

export function isFlashLive(db: Database) {
  return db.flashSale.active && new Date(db.flashSale.endsAt).getTime() > Date.now();
}

/** Single source of truth for what a product costs right now. */
export function priceFor(product: Product, db: Database) {
  let price = product.salePrice ?? product.regularPrice;
  const parentId = db.categories.find((c) => c.id === product.categoryId)?.parentId;

  for (const rule of db.discounts) {
    if (!rule.active) continue;
    const matches =
      rule.scope === "brand"
        ? rule.targetId === product.brandId
        : rule.targetId === product.categoryId || rule.targetId === parentId;
    if (matches) price = Math.min(price, Math.round(product.regularPrice * (1 - rule.percent / 100)));
  }

  const deal = isFlashLive(db) ? db.flashSale.items.find((i) => i.productId === product.id) : undefined;
  if (deal) price = Math.min(price, deal.price);

  const compareAt = price < product.regularPrice ? product.regularPrice : null;
  return {
    price,
    compareAt,
    discountPercent: compareAt ? Math.round((1 - price / compareAt) * 100) : 0,
    inFlashSale: Boolean(deal),
  };
}

export function toProductViews(db: Database, products: Product[] = db.products): ProductView[] {
  const brandNames = new Map(db.brands.map((b) => [b.id, b.name]));
  const categoryNames = new Map(db.categories.map((c) => [c.id, c.name]));
  const ratings = new Map<ID, { sum: number; n: number }>();
  for (const review of db.reviews) {
    if (review.status !== "approved") continue;
    const entry = ratings.get(review.productId) ?? { sum: 0, n: 0 };
    ratings.set(review.productId, { sum: entry.sum + review.rating, n: entry.n + 1 });
  }
  return products.map((product) => {
    const r = ratings.get(product.id);
    return {
      ...product,
      ...priceFor(product, db),
      rating: r ? r.sum / r.n : 0,
      reviewCount: r?.n ?? 0,
      brandName: brandNames.get(product.brandId) ?? "Unbranded",
      categoryName: categoryNames.get(product.categoryId) ?? "Uncategorised",
    };
  });
}

/** Products shoppers can see: active, in a visible category, from an active brand. */
export function storefrontProducts(db: Database) {
  const hidden = new Set(
    db.categories.filter((c) => !c.visible).flatMap((c) => categoryFamily(db.categories, c.id)),
  );
  const offBrands = new Set(db.brands.filter((b) => !b.active).map((b) => b.id));
  return toProductViews(
    db,
    db.products.filter((p) => p.status === "active" && !hidden.has(p.categoryId) && !offBrands.has(p.brandId)),
  );
}

export const emptyQuery: ProductQuery = {
  search: "",
  categoryIds: [],
  brandIds: [],
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  onSaleOnly: false,
  sort: "popular",
};

export function searchScore(product: ProductView, search: string) {
  const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return 1;
  const name = product.name.toLowerCase();
  const haystack = `${name} ${product.brandName} ${product.categoryName} ${product.sku}`.toLowerCase();
  if (!terms.every((t) => haystack.includes(t))) return 0;
  return 1 + terms.filter((t) => name.includes(t)).length;
}

export function queryProducts(products: ProductView[], query: ProductQuery, categories: Category[]) {
  const allowed = new Set(query.categoryIds.flatMap((id) => categoryFamily(categories, id)));
  const result = products.filter(
    (p) =>
      (!allowed.size || allowed.has(p.categoryId)) &&
      (!query.brandIds.length || query.brandIds.includes(p.brandId)) &&
      (query.minPrice === null || p.price >= query.minPrice) &&
      (query.maxPrice === null || p.price <= query.maxPrice) &&
      (!query.inStockOnly || p.stock > 0) &&
      (!query.onSaleOnly || p.compareAt !== null) &&
      searchScore(p, query.search) > 0,
  );
  const sorters = {
    popular: (a: ProductView, b: ProductView) => b.sold - a.sold,
    newest: (a: ProductView, b: ProductView) => b.createdAt.localeCompare(a.createdAt),
    "price-asc": (a: ProductView, b: ProductView) => a.price - b.price,
    "price-desc": (a: ProductView, b: ProductView) => b.price - a.price,
    rating: (a: ProductView, b: ProductView) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  };
  return result.sort(sorters[query.sort]);
}
