import type { HomeSectionType, OrderStatus, PaymentMethod, SortKey } from "@/types";

export const DB_KEY = "zengadget.db";
export const SESSION_KEY = "zengadget.session";
export const DB_VERSION = 1;

export const LOW_STOCK_THRESHOLD = 8;
export const PAGE_SIZE = 12;

export const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Returned",
];

/** The forward path shown on the order timeline. */
export const ORDER_FLOW: OrderStatus[] = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  bkash: "bKash",
  nagad: "Nagad",
  card: "Debit / Credit Card",
};

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "popular", label: "Most popular" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

export const SECTION_LABELS: Record<HomeSectionType, string> = {
  categories: "Popular categories",
  flash: "Flash deals",
  newArrivals: "New arrivals",
  promo: "Promotional banners",
  bestSellers: "Best sellers",
  featured: "Featured products",
  category: "Category product row",
  wide: "Wide banner",
  brands: "Brand showcase",
  reviews: "Customer reviews",
  newsletter: "Newsletter signup",
};

export const CITIES = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
  "Cumilla",
  "Gazipur",
  "Narayanganj",
  "Bogura",
];

export const DEMO_NOTICE =
  "Demo store: checkout, sign-in, payments and admin data run only in this browser. No real orders are placed, no money is charged, and nothing here is secure authentication.";
