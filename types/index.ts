export type ID = string;

export type ProductStatus = "active" | "draft" | "archived";

export interface ProductVariant {
  id: ID;
  name: string;
  priceDelta: number;
  stock: number;
}

export interface Specification {
  label: string;
  value: string;
}

export interface Product {
  id: ID;
  name: string;
  slug: string;
  sku: string;
  brandId: ID;
  categoryId: ID;
  images: string[];
  shortDescription: string;
  description: string;
  features: string[];
  specifications: Specification[];
  warranty: string;
  regularPrice: number;
  salePrice: number | null;
  costPrice: number;
  stock: number;
  variantLabel: string;
  variants: ProductVariant[];
  status: ProductStatus;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  sold: number;
  createdAt: string;
}

export interface Category {
  id: ID;
  name: string;
  slug: string;
  description: string;
  image: string;
  icon: string;
  parentId: ID | null;
  visible: boolean;
}

export interface Brand {
  id: ID;
  name: string;
  slug: string;
  logo: string;
  description: string;
  active: boolean;
}

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Returned";

export type PaymentMethod = "cod" | "bkash" | "nagad" | "card";
export type DeliveryArea = "inside" | "outside";

export interface OrderItem {
  productId: ID;
  variantId: ID | null;
  name: string;
  image: string;
  variantName: string;
  price: number;
  cost: number;
  qty: number;
}

export interface OrderEvent {
  status: OrderStatus;
  at: string;
  note: string;
}

export interface ShippingInfo {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  area: DeliveryArea;
  note: string;
}

export interface Order {
  id: ID;
  customerId: ID;
  shipping: ShippingInfo;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  couponCode: string;
  paymentMethod: PaymentMethod;
  paid: boolean;
  status: OrderStatus;
  history: OrderEvent[];
  createdAt: string;
}

export interface Customer {
  id: ID;
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  status: "active" | "blocked";
  joinedAt: string;
}

export interface Review {
  id: ID;
  productId: ID;
  author: string;
  rating: number;
  title: string;
  comment: string;
  status: "pending" | "approved" | "rejected";
  verified: boolean;
  createdAt: string;
}

export interface Coupon {
  id: ID;
  code: string;
  description: string;
  type: "percent" | "fixed";
  value: number;
  minSpend: number;
  maxDiscount: number;
  expiresAt: string;
  active: boolean;
  used: number;
}

export interface DiscountRule {
  id: ID;
  name: string;
  scope: "category" | "brand";
  targetId: ID;
  percent: number;
  active: boolean;
}

export interface FlashSale {
  active: boolean;
  title: string;
  subtitle: string;
  endsAt: string;
  items: { productId: ID; price: number }[];
}

export type BannerPlacement = "hero" | "promo" | "wide";
export type BannerTheme = "dark" | "lime" | "light";

export interface Banner {
  id: ID;
  placement: BannerPlacement;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  href: string;
  image: string;
  theme: BannerTheme;
  active: boolean;
  order: number;
}

export type HomeSectionType =
  | "categories"
  | "flash"
  | "newArrivals"
  | "promo"
  | "bestSellers"
  | "featured"
  | "category"
  | "wide"
  | "brands"
  | "reviews"
  | "newsletter";

export interface HomeSection {
  id: ID;
  type: HomeSectionType;
  title: string;
  categoryId: ID | null;
  active: boolean;
}

export interface FooterLink {
  label: string;
  href: string;
}

export interface SiteContent {
  announcement: { active: boolean; messages: string[] };
  homeSections: HomeSection[];
  footer: {
    about: string;
    columns: { title: string; links: FooterLink[] }[];
    copyright: string;
  };
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  logo: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  hours: string;
  currency: string;
  delivery: { inside: number; outside: number; freeThreshold: number };
  payments: Record<PaymentMethod, boolean>;
  returnPolicy: string;
  refundPolicy: string;
  privacyPolicy: string;
  terms: string;
  social: { facebook: string; instagram: string; youtube: string; tiktok: string };
  seo: { title: string; description: string; keywords: string };
  admin: { name: string; email: string; role: string };
}

export interface Subscriber {
  id: ID;
  email: string;
  createdAt: string;
}

export interface InventoryLog {
  id: ID;
  productId: ID;
  variantId: ID | null;
  change: number;
  stockAfter: number;
  reason: string;
  createdAt: string;
}

export interface Activity {
  id: ID;
  type: "order" | "product" | "customer" | "review" | "inventory" | "marketing";
  message: string;
  createdAt: string;
  read: boolean;
}

export interface Database {
  version: number;
  products: Product[];
  categories: Category[];
  brands: Brand[];
  orders: Order[];
  customers: Customer[];
  reviews: Review[];
  coupons: Coupon[];
  discounts: DiscountRule[];
  flashSale: FlashSale;
  banners: Banner[];
  content: SiteContent;
  settings: StoreSettings;
  subscribers: Subscriber[];
  inventoryLog: InventoryLog[];
  activities: Activity[];
}

export interface CartLine {
  productId: ID;
  variantId: ID | null;
  qty: number;
}

export interface Session {
  customerId: ID | null;
  cart: CartLine[];
  wishlist: ID[];
  couponCode: string;
  lastOrderId: ID | null;
}

/** A product decorated with computed, display-ready values. */
export interface ProductView extends Product {
  price: number;
  compareAt: number | null;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  brandName: string;
  categoryName: string;
  inFlashSale: boolean;
}

export type SortKey = "popular" | "newest" | "price-asc" | "price-desc" | "rating";

export interface ProductQuery {
  search: string;
  categoryIds: ID[];
  brandIds: ID[];
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  onSaleOnly: boolean;
  sort: SortKey;
}
