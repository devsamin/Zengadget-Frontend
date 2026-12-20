import { uid } from "@/lib/format";
import type {
  Banner,
  Coupon,
  Customer,
  DiscountRule,
  FlashSale,
  ID,
  Review,
  SiteContent,
  StoreSettings,
} from "@/types";
import { database, upsert, withActivity } from "./store";

export const inventoryService = {
  async adjust(productId: ID, variantId: ID | null, newStock: number, reason: string) {
    database.update((db) => {
      const product = db.products.find((p) => p.id === productId);
      if (!product) return db;
      const before = variantId ? (product.variants.find((v) => v.id === variantId)?.stock ?? 0) : product.stock;
      const variants = product.variants.map((v) => (v.id === variantId ? { ...v, stock: newStock } : v));
      const stock = variants.length ? variants.reduce((s, v) => s + v.stock, 0) : newStock;
      const next = {
        ...db,
        products: db.products.map((p) => (p.id === productId ? { ...p, variants, stock } : p)),
        inventoryLog: [
          {
            id: uid("il"),
            productId,
            variantId,
            change: newStock - before,
            stockAfter: stock,
            reason,
            createdAt: new Date().toISOString(),
          },
          ...db.inventoryLog,
        ].slice(0, 300),
      };
      return withActivity(next, "inventory", `Stock updated for ${product.name} (${stock} on hand)`);
    });
  },
};

export const customerService = {
  async setStatus(id: ID, status: Customer["status"]) {
    database.update((db) => ({ ...db, customers: db.customers.map((c) => (c.id === id ? { ...c, status } : c)) }));
  },
  async save(customer: Customer) {
    database.update((db) => ({ ...db, customers: upsert(db.customers, customer) }));
  },
};

export const reviewService = {
  async submit(input: Pick<Review, "productId" | "author" | "rating" | "title" | "comment">) {
    database.update((db) => {
      const review: Review = {
        ...input,
        id: uid("r"),
        status: "pending",
        verified: false,
        createdAt: new Date().toISOString(),
      };
      return withActivity({ ...db, reviews: [review, ...db.reviews] }, "review", `${input.author} left a review awaiting approval`);
    });
  },
  async setStatus(id: ID, status: Review["status"]) {
    database.update((db) => ({ ...db, reviews: db.reviews.map((r) => (r.id === id ? { ...r, status } : r)) }));
  },
  async remove(id: ID) {
    database.update((db) => ({ ...db, reviews: db.reviews.filter((r) => r.id !== id) }));
  },
};

export const marketingService = {
  async saveCoupon(input: Omit<Coupon, "id" | "used"> & { id?: ID }) {
    const db = database.getSnapshot();
    const code = input.code.trim().toUpperCase();
    if (db.coupons.some((c) => c.code === code && c.id !== input.id)) throw new Error(`Coupon ${code} already exists.`);
    const existing = db.coupons.find((c) => c.id === input.id);
    const coupon: Coupon = { ...input, code, id: existing?.id ?? uid("cp"), used: existing?.used ?? 0 };
    database.update((current) => ({ ...current, coupons: upsert(current.coupons, coupon) }));
  },
  async removeCoupon(id: ID) {
    database.update((db) => ({ ...db, coupons: db.coupons.filter((c) => c.id !== id) }));
  },
  async saveDiscount(input: Omit<DiscountRule, "id"> & { id?: ID }) {
    const rule: DiscountRule = { ...input, id: input.id ?? uid("d") };
    database.update((db) => ({ ...db, discounts: upsert(db.discounts, rule) }));
  },
  async removeDiscount(id: ID) {
    database.update((db) => ({ ...db, discounts: db.discounts.filter((d) => d.id !== id) }));
  },
  async saveFlashSale(flashSale: FlashSale) {
    database.update((db) => withActivity({ ...db, flashSale }, "marketing", "Flash sale settings updated"));
  },
  async saveBanner(input: Omit<Banner, "id"> & { id?: ID }) {
    const banner: Banner = { ...input, id: input.id ?? uid("ban") };
    database.update((db) => ({ ...db, banners: upsert(db.banners, banner) }));
  },
  async removeBanner(id: ID) {
    database.update((db) => ({ ...db, banners: db.banners.filter((b) => b.id !== id) }));
  },
  async subscribe(email: string) {
    const value = email.trim().toLowerCase();
    if (database.getSnapshot().subscribers.some((s) => s.email === value)) throw new Error("You are already subscribed.");
    database.update((db) => ({
      ...db,
      subscribers: [{ id: uid("s"), email: value, createdAt: new Date().toISOString() }, ...db.subscribers],
    }));
  },
  async unsubscribe(id: ID) {
    database.update((db) => ({ ...db, subscribers: db.subscribers.filter((s) => s.id !== id) }));
  },
};

export const contentService = {
  async saveContent(changes: Partial<SiteContent>) {
    database.update((db) => ({ ...db, content: { ...db.content, ...changes } }));
  },
  async saveSettings(changes: Partial<StoreSettings>) {
    database.update((db) => ({ ...db, settings: { ...db.settings, ...changes } }));
  },
  async markActivitiesRead() {
    database.update((db) => ({ ...db, activities: db.activities.map((a) => ({ ...a, read: true })) }));
  },
  async resetDemo() {
    database.reset();
  },
};
