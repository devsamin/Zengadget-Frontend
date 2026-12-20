import { DB_KEY, DB_VERSION, SESSION_KEY } from "@/constants";
import { createSeedDatabase } from "@/data/seed";
import { uid } from "@/lib/format";
import type { Activity, Database, Session } from "@/types";
import { createPersistentStore } from "./storage";

export const database = createPersistentStore<Database>(
  DB_KEY,
  createSeedDatabase,
  (v) => (v as Database).version === DB_VERSION,
);

export const emptySession: Session = { customerId: null, cart: [], wishlist: [], couponCode: "", lastOrderId: null };

export const sessionStore = createPersistentStore<Session>(
  SESSION_KEY,
  () => emptySession,
  (v) => Array.isArray((v as Session).cart),
);

export function withActivity(db: Database, type: Activity["type"], message: string): Database {
  const entry: Activity = { id: uid("a"), type, message, createdAt: new Date().toISOString(), read: false };
  return { ...db, activities: [entry, ...db.activities].slice(0, 40) };
}

export function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];
}
