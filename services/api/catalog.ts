import { apiRequest } from "@/lib/api/client";
import type {
  ApiBrand,
  ApiCategory,
  ApiProductCard,
  ApiProductDetail,
  ApiProductSuggestion,
  ApiVariant,
  BrandWithCount,
  CategoryWithCount,
} from "@/lib/api/catalog-types";
import type { Paginated } from "@/lib/api/types";
import type { Brand, Category, ProductVariant, ProductView } from "@/types";

const s = (n: number) => String(n);

/** ProductView plus the brand/category slugs the API returns (used for deep links). */
export interface ProductViewWithSlugs extends ProductView {
  brandSlug: string;
  categorySlug: string;
}

function mapVariant(v: ApiVariant): ProductVariant {
  return { id: s(v.id), name: v.name, priceDelta: v.priceDelta, stock: v.stock };
}

/** API product card/detail → the display-ready ProductView the UI already renders. */
export function mapProduct(p: ApiProductCard | ApiProductDetail): ProductViewWithSlugs {
  const detail = p as ApiProductDetail;
  return {
    id: s(p.id),
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    brandId: s(p.brandId),
    categoryId: s(p.categoryId),
    images: p.images,
    shortDescription: p.shortDescription,
    description: detail.description ?? "",
    features: detail.features ?? [],
    specifications: detail.specifications ?? [],
    warranty: detail.warranty ?? "",
    regularPrice: p.regularPrice,
    salePrice: p.salePrice,
    costPrice: 0,
    stock: p.stock,
    variantLabel: p.variantLabel,
    variants: p.variants.map(mapVariant),
    status: p.status,
    featured: p.featured,
    bestSeller: p.bestSeller,
    newArrival: p.newArrival,
    sold: p.sold,
    createdAt: p.createdAt,
    // Server-computed display values:
    price: p.price,
    compareAt: p.compareAt,
    discountPercent: p.discountPercent,
    rating: p.rating,
    reviewCount: p.reviewCount,
    brandName: p.brandName,
    categoryName: p.categoryName,
    inFlashSale: p.inFlashSale,
    brandSlug: p.brandSlug,
    categorySlug: p.categorySlug,
  };
}

export function mapCategory(c: ApiCategory): CategoryWithCount {
  return {
    id: s(c.id),
    name: c.name,
    slug: c.slug,
    description: c.description ?? "",
    image: c.image ?? "",
    icon: c.icon ?? "",
    parentId: c.parentId === null || c.parentId === undefined ? null : s(c.parentId),
    visible: c.visible ?? true,
    productCount: c.productCount ?? 0,
  };
}

/** The UI's Category type (without the count) for places that take plain categories. */
export function toCategory(c: CategoryWithCount): Category {
  return { ...c };
}

export function mapBrand(b: ApiBrand): BrandWithCount {
  return {
    id: s(b.id),
    name: b.name,
    slug: b.slug,
    logo: b.logo ?? "",
    description: b.description ?? "",
    active: b.active ?? true,
    productCount: b.productCount ?? 0,
  };
}

export function toBrand(b: BrandWithCount): Brand {
  return { id: b.id, name: b.name, slug: b.slug, logo: b.logo, description: b.description, active: b.active };
}

export interface ProductListParams {
  search?: string;
  category?: string; // comma-separated ids or slugs
  brand?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  inStock?: boolean;
  onSale?: boolean;
  featured?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  flashSale?: boolean;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export interface ProductPage {
  products: ProductViewWithSlugs[];
  count: number;
  totalPages: number;
  page: number;
}

export interface Suggestion {
  id: string;
  name: string;
  slug: string;
  image: string;
  price: number;
}

export const catalogApi = {
  async products(params: ProductListParams): Promise<ProductPage> {
    const data = await apiRequest<Paginated<ApiProductCard>>("/products/", {
      params: {
        search: params.search || undefined,
        category: params.category || undefined,
        brand: params.brand || undefined,
        minPrice: params.minPrice ?? undefined,
        maxPrice: params.maxPrice ?? undefined,
        inStock: params.inStock || undefined,
        onSale: params.onSale || undefined,
        featured: params.featured || undefined,
        bestSeller: params.bestSeller || undefined,
        newArrival: params.newArrival || undefined,
        flashSale: params.flashSale || undefined,
        sort: params.sort || undefined,
        page: params.page ?? undefined,
        pageSize: params.pageSize ?? undefined,
      },
      auth: false,
    });
    return {
      products: data.results.map(mapProduct),
      count: data.count,
      totalPages: data.totalPages,
      page: data.page,
    };
  },

  async product(slug: string): Promise<ProductViewWithSlugs> {
    const data = await apiRequest<ApiProductDetail>(`/products/${encodeURIComponent(slug)}/`, { auth: false });
    return mapProduct(data);
  },

  async related(slug: string): Promise<ProductViewWithSlugs[]> {
    const data = await apiRequest<ApiProductCard[]>(`/products/${encodeURIComponent(slug)}/related/`, { auth: false });
    return data.map(mapProduct);
  },

  async suggest(q: string): Promise<Suggestion[]> {
    const data = await apiRequest<ApiProductSuggestion[]>("/products/suggest/", { params: { q }, auth: false });
    return data.map((x) => ({ id: s(x.id), name: x.name, slug: x.slug, image: x.image, price: x.price }));
  },

  async categories(): Promise<CategoryWithCount[]> {
    const data = await apiRequest<ApiCategory[]>("/categories/", { auth: false });
    return data.map(mapCategory);
  },

  async brands(): Promise<BrandWithCount[]> {
    const data = await apiRequest<ApiBrand[]>("/brands/", { auth: false });
    return data.map(mapBrand);
  },
};
