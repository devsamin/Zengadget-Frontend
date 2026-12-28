/** Back-office endpoints (`/admin/...`). API ids are numbers; the UI uses strings. */
import { apiRequest } from "@/lib/api/client";
import type { ApiBrand, ApiCategory, ApiProductDetail } from "@/lib/api/catalog-types";
import type { ApiOrder, ApiOrderSummary } from "@/lib/api/order-types";
import type { Paginated, UserRole } from "@/lib/api/types";
import type {
  Activity,
  Banner,
  Coupon,
  Customer,
  DiscountRule,
  FlashSale,
  HomeSection,
  OrderStatus,
  PaymentMethod,
  Review,
  SiteContent,
  StoreSettings,
  Subscriber,
} from "@/types";
import type { BrandInput, CategoryInput, ProductInput } from "@/types/admin";
import { mapBrand, mapCategory, mapProduct } from "./catalog";
import { mapOrder } from "./orders";

const s = String;
const n = Number;
/** Rows created in the form have temporary ids; only numeric ids exist on the server. */
const serverId = (id?: string) => (id && /^\d+$/.test(id) ? Number(id) : undefined);

type Params = Record<string, string | number | boolean | null | undefined>;

/** Walks a paginated list. The admin tables search and sort in the browser. */
async function all<T>(path: string, params: Params = {}, maxPages = Infinity): Promise<T[]> {
  const rows: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const data = await apiRequest<Paginated<T>>(path, { params: { ...params, page, pageSize: 100 } });
    rows.push(...data.results);
    if (page >= data.totalPages) break;
  }
  return rows;
}

const save = <T>(base: string, id: string | undefined, body: unknown) =>
  apiRequest<T>(id ? `${base}${id}/` : base, { method: id ? "PATCH" : "POST", body });
const remove = (base: string, id: string) => apiRequest<void>(`${base}${id}/`, { method: "DELETE" });

// --- Catalogue ----------------------------------------------------------------

type ApiAdminProduct = ApiProductDetail & { costPrice: number };
const mapAdminProduct = (p: ApiAdminProduct) => ({ ...mapProduct(p), costPrice: p.costPrice });
export type AdminProduct = ReturnType<typeof mapAdminProduct>;

function productBody(input: Partial<ProductInput>) {
  const { brandId, categoryId, variants, ...rest } = input;
  return {
    ...rest,
    ...(brandId !== undefined && { brandId: n(brandId) }),
    ...(categoryId !== undefined && { categoryId: n(categoryId) }),
    ...(variants !== undefined && { variants: variants.map(({ id, ...v }) => ({ ...v, id: serverId(id) })) }),
  };
}

export const adminCatalog = {
  products: async () => (await all<ApiAdminProduct>("/admin/products/")).map(mapAdminProduct),
  product: async (id: string) => mapAdminProduct(await apiRequest<ApiAdminProduct>(`/admin/products/${id}/`)),
  saveProduct: async (input: Partial<ProductInput>, id?: string) =>
    mapAdminProduct(await save<ApiAdminProduct>("/admin/products/", id, productBody(input))),
  removeProduct: (id: string) => remove("/admin/products/", id),

  categories: async () => (await apiRequest<ApiCategory[]>("/admin/categories/")).map(mapCategory),
  saveCategory: ({ id, parentId, name, slug, description, image, icon, visible }: CategoryInput) =>
    save("/admin/categories/", id, { name, slug, description, image, icon, visible, parentId: parentId ? n(parentId) : null }),
  removeCategory: (id: string) => remove("/admin/categories/", id),

  brands: async () => (await apiRequest<ApiBrand[]>("/admin/brands/")).map(mapBrand),
  saveBrand: ({ id, name, slug, logo, description, active }: BrandInput) =>
    save("/admin/brands/", id, { name, slug, logo, description, active }),
  removeBrand: (id: string) => remove("/admin/brands/", id),

  /** Uploads to Cloudinary through the backend and returns the image URL. */
  async upload(file: File, kind: "products" | "categories" | "brands" | "banners" | "settings") {
    const form = new FormData();
    form.append("file", file);
    form.append("kind", kind);
    return (await apiRequest<{ url: string }>("/admin/uploads/", { method: "POST", form })).url;
  },
};

// --- Inventory ----------------------------------------------------------------

interface ApiInventoryItem {
  id: number;
  name: string;
  sku: string;
  image: string;
  stock: number;
  costPrice: number;
  variantLabel: string;
  variants: { id: number; name: string; priceDelta: number; stock: number }[];
}
const mapInventory = (p: ApiInventoryItem) => ({ ...p, id: s(p.id), variants: p.variants.map((v) => ({ ...v, id: s(v.id) })) });
export type InventoryItem = ReturnType<typeof mapInventory>;

interface ApiInventoryLog {
  id: number;
  productId: number;
  productName: string;
  variantName: string;
  change: number;
  stockAfter: number;
  reason: string;
  actorName: string;
  createdAt: string;
}
const mapLog = (l: ApiInventoryLog) => ({ ...l, id: s(l.id), productId: s(l.productId) });
export type StockLog = ReturnType<typeof mapLog>;

export const adminInventory = {
  items: async () => (await all<ApiInventoryItem>("/admin/inventory/")).map(mapInventory),
  /** The latest 300 movements. */
  logs: async () => (await all<ApiInventoryLog>("/admin/inventory/logs/", {}, 3)).map(mapLog),
  adjust: (productId: string, variantId: string | null, newStock: number, reason: string) =>
    apiRequest("/admin/inventory/adjust/", {
      method: "POST",
      body: { productId: n(productId), variantId: variantId ? n(variantId) : null, newStock, reason },
    }),
};

// --- Sales --------------------------------------------------------------------

export type AdminOrderRow = ApiOrderSummary & { customerId: string; customerName: string; phone: string; city: string };

type ApiAdminOrder = ApiOrder & { allowedStatuses: OrderStatus[] };

export interface AdminCustomer extends Customer {
  isGuest: boolean;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  /** The login behind this profile; null for guests. */
  accountEmail: string | null;
  accountRole: UserRole | null;
}

interface ApiAdminReview extends Omit<Review, "id" | "productId"> {
  id: number;
  productId: number;
  productName: string;
}
export type AdminReview = Review & { productName: string };

export const adminSales = {
  orders: (params: { customer?: string; from?: string; to?: string; status?: OrderStatus } = {}) =>
    all<AdminOrderRow>("/admin/orders/", params),
  orderCount: async (status: OrderStatus) =>
    (await apiRequest<Paginated<unknown>>("/admin/orders/", { params: { status, pageSize: 1 } })).count,
  async order(number: string) {
    const o = await apiRequest<ApiAdminOrder>(`/admin/orders/${encodeURIComponent(number)}/`);
    return { ...mapOrder(o), allowedStatuses: o.allowedStatuses };
  },
  setStatus: (number: string, status: OrderStatus, note: string) =>
    apiRequest(`/admin/orders/${encodeURIComponent(number)}/status/`, { method: "POST", body: { status, note } }),

  customers: () => all<AdminCustomer>("/admin/customers/"),
  customer: (id: string) => apiRequest<AdminCustomer>(`/admin/customers/${encodeURIComponent(id)}/`),
  setCustomerStatus: (id: string, status: Customer["status"]) =>
    apiRequest(`/admin/customers/${id}/`, { method: "PATCH", body: { status } }),

  reviews: async (): Promise<AdminReview[]> =>
    (await all<ApiAdminReview>("/admin/reviews/")).map((r) => ({ ...r, id: s(r.id), productId: s(r.productId) })),
  reviewCount: async (status: Review["status"]) =>
    (await apiRequest<Paginated<unknown>>("/admin/reviews/", { params: { status, pageSize: 1 } })).count,
  setReviewStatus: (id: string, status: Review["status"]) =>
    apiRequest(`/admin/reviews/${id}/`, { method: "PATCH", body: { status } }),
  removeReview: (id: string) => remove("/admin/reviews/", id),
};

// --- Marketing ----------------------------------------------------------------

type Numbered<T> = Omit<T, "id"> & { id: number };
const stringId = <T extends { id: number }>(row: T) => ({ ...row, id: s(row.id) });

export type CouponInput = Omit<Coupon, "id" | "used"> & { id?: string };
export type DiscountInput = Omit<DiscountRule, "id"> & { id?: string };
export type BannerInput = Omit<Banner, "id"> & { id?: string };
export type AdminDiscount = DiscountRule & { targetName: string };
export interface AdminFlashSale extends Omit<FlashSale, "items"> {
  items: { productId: string; price: number; productName: string; regularPrice: number }[];
}
interface ApiFlashSale extends Omit<FlashSale, "items" | "endsAt"> {
  endsAt: string | null;
  items: { productId: number; price: number; productName: string; regularPrice: number }[];
}
const mapFlash = (f: ApiFlashSale): AdminFlashSale => ({
  active: f.active,
  title: f.title,
  subtitle: f.subtitle,
  // One format, so an untouched draft compares equal to the saved sale.
  endsAt: new Date(f.endsAt ?? Date.now() + 7 * 86_400_000).toISOString(),
  items: f.items.map((i) => ({ ...i, productId: s(i.productId) })),
});

export const adminMarketing = {
  coupons: async () => (await all<Numbered<Coupon>>("/admin/coupons/")).map(stringId),
  saveCoupon: ({ id, code, description, type, value, minSpend, maxDiscount, expiresAt, active }: CouponInput) =>
    save("/admin/coupons/", id, { code, description, type, value, minSpend, maxDiscount, expiresAt, active }),
  removeCoupon: (id: string) => remove("/admin/coupons/", id),

  discounts: async (): Promise<AdminDiscount[]> =>
    (await apiRequest<(Omit<AdminDiscount, "id" | "targetId"> & { id: number; targetId: number })[]>("/admin/discounts/")).map(
      (d) => ({ ...d, id: s(d.id), targetId: s(d.targetId) }),
    ),
  saveDiscount: ({ id, name, scope, targetId, percent, active }: DiscountInput) =>
    save("/admin/discounts/", id, { name, scope, targetId: n(targetId), percent, active }),
  removeDiscount: (id: string) => remove("/admin/discounts/", id),

  flashSale: async () => mapFlash(await apiRequest<ApiFlashSale>("/admin/flash-sale/")),
  saveFlashSale: async ({ active, title, subtitle, endsAt, items }: AdminFlashSale) =>
    mapFlash(
      await apiRequest<ApiFlashSale>("/admin/flash-sale/", {
        method: "PUT",
        body: { active, title, subtitle, endsAt, items: items.map((i) => ({ productId: n(i.productId), price: i.price })) },
      }),
    ),

  banners: async () => (await apiRequest<Numbered<Banner>[]>("/admin/banners/")).map(stringId),
  saveBanner: ({ id, placement, eyebrow, title, subtitle, ctaLabel, href, image, theme, active, order }: BannerInput) =>
    save("/admin/banners/", id, { placement, eyebrow, title, subtitle, ctaLabel, href, image, theme, active, order }),
  removeBanner: (id: string) => remove("/admin/banners/", id),

  subscribers: async () => (await all<Numbered<Subscriber>>("/admin/subscribers/")).map(stringId),
  removeSubscriber: (id: string) => remove("/admin/subscribers/", id),
  exportSubscribers: () => apiRequest<string>("/admin/subscribers/export/"),
};

// --- Content & settings -------------------------------------------------------

type ApiSection = Omit<HomeSection, "id" | "categoryId"> & { id: number; categoryId: number | null };
const mapSection = (x: ApiSection): HomeSection => ({ ...x, id: s(x.id), categoryId: x.categoryId === null ? null : s(x.categoryId) });
type Content = Pick<SiteContent, "announcement" | "footer">;

export const adminContent = {
  sections: async () => (await apiRequest<ApiSection[]>("/admin/home-sections/")).map(mapSection),
  /** The full list in display order: missing sections are deleted, ones without an id are created. */
  saveSections: (sections: HomeSection[]) =>
    apiRequest("/admin/home-sections/", {
      method: "PUT",
      body: sections.map(({ id, categoryId, type, title, active }) => ({
        id: serverId(id),
        type,
        title,
        active,
        categoryId: categoryId ? n(categoryId) : null,
      })),
    }),
  content: () => apiRequest<Content>("/admin/content/"),
  saveContent: (changes: Partial<Content>) => apiRequest("/admin/content/", { method: "PATCH", body: changes }),
  settings: () => apiRequest<StoreSettings>("/admin/settings/"),
  saveSettings: (changes: Partial<StoreSettings>) => apiRequest("/admin/settings/", { method: "PATCH", body: changes }),
};

// --- Dashboard, reports, staff ------------------------------------------------

export interface Summary {
  revenue: number;
  orders: number;
  units: number;
  average: number;
  profit: number;
}
export interface SummaryWithTrends {
  current: Summary;
  previous: Summary;
  trends: Record<keyof Summary, number | null>;
}
export interface SeriesPoint {
  label: string;
  date: string;
  revenue: number;
  orders: number;
}
export interface ProductSales {
  id: number | null;
  name: string;
  image: string;
  units: number;
  revenue: number;
  profit: number;
}
export interface Dashboard {
  summary: SummaryWithTrends;
  series: SeriesPoint[];
  statusBreakdown: { label: OrderStatus; value: number }[];
  bestSellers: ProductSales[];
  recentOrders: AdminOrderRow[];
  lowStock: { id: number; name: string; sku: string; stock: number; image: string }[];
  counts: { products: number; customers: number; pendingOrders: number; lowStock: number };
}
export interface Report {
  summary: SummaryWithTrends;
  series: SeriesPoint[];
  statusBreakdown: { label: OrderStatus; value: number }[];
  paymentMethods: { method: PaymentMethod; orders: number; revenue: number }[];
  products: ProductSales[];
  categories: { label: string; value: number }[];
  customers: { id: string; name: string; phone: string; orders: number; spent: number }[];
}
export type ExportType = "orders" | "sales" | "products" | "customers";

export interface SearchResults {
  products: { id: number; name: string; sku: string; stock: number }[];
  orders: { id: string; customerName: string; total: number; status: OrderStatus }[];
  customers: { id: string; name: string; email: string; phone: string }[];
}

export type StaffRole = Exclude<UserRole, "customer">;
export interface Staff {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  isActive: boolean;
  /** Has not accepted the invitation yet. */
  isInvited: boolean;
  lastLogin: string | null;
  dateJoined: string;
}
/** A customer who was offered a role and has not accepted yet. */
export interface StaffInvitation {
  id: number;
  email: string;
  name: string;
  role: StaffRole;
  createdAt: string;
  expiresAt: string;
}

export const adminInsights = {
  dashboard: (days: number) => apiRequest<Dashboard>("/admin/dashboard/", { params: { days } }),
  report: (from: string, to: string) => apiRequest<Report>("/admin/reports/", { params: { from, to } }),
  exportReport: (type: ExportType, from: string, to: string) =>
    apiRequest<string>("/admin/reports/export/", { params: { type, from, to } }),
  async notifications() {
    const data = await apiRequest<{ unread: number; results: (Omit<Activity, "id"> & { id: number })[] }>("/admin/notifications/");
    return { unread: data.unread, results: data.results.map(stringId) as Activity[] };
  },
  markNotificationsRead: () => apiRequest<void>("/admin/notifications/read-all/", { method: "POST" }),
  search: (q: string) => apiRequest<SearchResults>("/admin/search/", { params: { q } }),

  staff: () => all<Staff>("/admin/staff/"),
  staffInvitations: () => apiRequest<StaffInvitation[]>("/admin/staff/invitations/"),
  cancelInvitation: (id: number) => remove("/admin/staff/invitations/", String(id)),
  /** Fails with `customer_exists` when the email belongs to a customer, unless `promoteCustomer` is set. */
  inviteStaff: (input: { email: string; name: string; role: StaffRole; promoteCustomer?: boolean }) =>
    apiRequest("/admin/staff/", { method: "POST", body: input }),
  updateStaff: (id: string, changes: { name?: string; role?: StaffRole; isActive?: boolean }) =>
    apiRequest(`/admin/staff/${id}/`, { method: "PATCH", body: changes }),
  deactivateStaff: (id: string) => remove("/admin/staff/", id),
};
