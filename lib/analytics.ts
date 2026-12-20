import { ORDER_STATUSES } from "@/constants";
import type { Database, Order } from "@/types";

const DAY = 86_400_000;

export const isRevenueOrder = (order: Order) => order.status !== "Cancelled" && order.status !== "Returned";

export interface DateRange {
  from: number;
  to: number;
}

export function lastDays(days: number, now = Date.now()): DateRange {
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return { from: end.getTime() - days * DAY + 1, to: end.getTime() };
}

export const ordersIn = (orders: Order[], { from, to }: DateRange) =>
  orders.filter((o) => {
    const t = new Date(o.createdAt).getTime();
    return t >= from && t <= to;
  });

export function summarise(orders: Order[]) {
  const paying = orders.filter(isRevenueOrder);
  const revenue = paying.reduce((sum, o) => sum + o.total, 0);
  const cost = paying.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.cost * i.qty, 0), 0);
  const goods = paying.reduce((sum, o) => sum + o.subtotal - o.discount, 0);
  return {
    revenue,
    orders: orders.length,
    units: paying.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.qty, 0), 0),
    average: paying.length ? revenue / paying.length : 0,
    profit: goods - cost,
  };
}

/** Percentage change against the previous period of equal length. */
export function trend(current: number, previous: number) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

export function series(orders: Order[], range: DateRange) {
  const days = Math.max(1, Math.round((range.to - range.from) / DAY));
  const step = days <= 31 ? 1 : days <= 120 ? 7 : 30;
  const buckets = Math.ceil(days / step);
  const label = new Intl.DateTimeFormat("en-GB", step >= 30 ? { month: "short" } : { day: "numeric", month: "short" });
  const points = Array.from({ length: buckets }, (_, i) => {
    const end = range.to - (buckets - 1 - i) * step * DAY;
    return { label: label.format(new Date(end)), revenue: 0, orders: 0 };
  });
  for (const order of ordersIn(orders, range)) {
    const back = Math.floor((range.to - new Date(order.createdAt).getTime()) / (step * DAY));
    const point = points[buckets - 1 - back];
    if (!point) continue;
    point.orders += 1;
    if (isRevenueOrder(order)) point.revenue += order.total;
  }
  return points;
}

export function statusBreakdown(orders: Order[]) {
  return ORDER_STATUSES.map((status) => ({ label: status, value: orders.filter((o) => o.status === status).length }));
}

export function productPerformance(orders: Order[]) {
  const map = new Map<string, { id: string; name: string; image: string; units: number; revenue: number; profit: number }>();
  for (const order of orders.filter(isRevenueOrder)) {
    for (const item of order.items) {
      const row = map.get(item.productId) ?? { id: item.productId, name: item.name, image: item.image, units: 0, revenue: 0, profit: 0 };
      row.units += item.qty;
      row.revenue += item.price * item.qty;
      row.profit += (item.price - item.cost) * item.qty;
      map.set(item.productId, row);
    }
  }
  return [...map.values()].sort((a, b) => b.units - a.units || b.revenue - a.revenue);
}

export function categoryRevenue(db: Database, orders: Order[]) {
  const totals = new Map<string, number>();
  for (const row of productPerformance(orders)) {
    const product = db.products.find((p) => p.id === row.id);
    const category = db.categories.find((c) => c.id === product?.categoryId);
    const root = db.categories.find((c) => c.id === category?.parentId) ?? category;
    const name = root?.name ?? "Other";
    totals.set(name, (totals.get(name) ?? 0) + row.revenue);
  }
  return [...totals].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function customerStats(orders: Order[]) {
  const map = new Map<string, { orders: number; spent: number; last: string }>();
  for (const order of orders) {
    const row = map.get(order.customerId) ?? { orders: 0, spent: 0, last: "" };
    row.orders += 1;
    if (isRevenueOrder(order)) row.spent += order.total;
    if (order.createdAt > row.last) row.last = order.createdAt;
    map.set(order.customerId, row);
  }
  return map;
}
