/**
 * Raw catalogue response shapes from the API. IDs arrive as integers; the mappers in
 * services/api/catalog.ts normalise them to strings so the existing UI types (which use
 * `ID = string`) keep working unchanged.
 */

export interface ApiVariant {
  id: number;
  name: string;
  priceDelta: number;
  stock: number;
}

export interface ApiSpecification {
  label: string;
  value: string;
}

export interface ApiProductCard {
  id: number;
  name: string;
  slug: string;
  sku: string;
  brandId: number;
  categoryId: number;
  brandName: string;
  categoryName: string;
  brandSlug: string;
  categorySlug: string;
  images: string[];
  shortDescription: string;
  regularPrice: number;
  salePrice: number | null;
  stock: number;
  variantLabel: string;
  variants: ApiVariant[];
  status: "active" | "draft" | "archived";
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  sold: number;
  rating: number;
  reviewCount: number;
  createdAt: string;
  price: number;
  compareAt: number | null;
  discountPercent: number;
  inFlashSale: boolean;
}

export interface ApiProductDetail extends ApiProductCard {
  description: string;
  features: string[];
  specifications: ApiSpecification[];
  warranty: string;
}

export interface ApiProductSuggestion {
  id: number;
  name: string;
  slug: string;
  image: string;
  price: number;
}

export interface ApiCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string;
  icon: string;
  parentId: number | null;
  visible: boolean;
  position: number;
  productCount: number;
}

export interface ApiBrand {
  id: number;
  name: string;
  slug: string;
  logo: string;
  description: string;
  active: boolean;
  productCount: number;
}

export interface ApiReview {
  id: number;
  productId: number;
  author: string;
  rating: number;
  title: string;
  comment: string;
  status: "pending" | "approved" | "rejected";
  verified: boolean;
  createdAt: string;
}

/** Category/brand with the server-computed product count the filter panel shows. */
export interface CategoryWithCount {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  icon: string;
  parentId: string | null;
  visible: boolean;
  productCount: number;
}

export interface BrandWithCount {
  id: string;
  name: string;
  slug: string;
  logo: string;
  description: string;
  active: boolean;
  productCount: number;
}
