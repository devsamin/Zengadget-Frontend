import { cartTotals, resolveCart } from "@/lib/cart";
import { uid } from "@/lib/format";
import type { Database, ID, InventoryLog, Order, OrderItem, OrderStatus, PaymentMethod, ShippingInfo } from "@/types";
import { database, sessionStore, withActivity } from "./store";

const releases = (status: OrderStatus) => status === "Cancelled" || status === "Returned";

/** Moves stock for every line: direction -1 reserves it, +1 puts it back. */
function moveStock(db: Database, items: OrderItem[], direction: 1 | -1, reason: string): Database {
  const logs: InventoryLog[] = [];
  let products = db.products;
  for (const item of items) {
    products = products.map((p) => {
      if (p.id !== item.productId) return p;
      const change = direction * item.qty;
      const variants = p.variants.map((v) => (v.id === item.variantId ? { ...v, stock: Math.max(0, v.stock + change) } : v));
      const stock = variants.length ? variants.reduce((s, v) => s + v.stock, 0) : Math.max(0, p.stock + change);
      logs.push({
        id: uid("il"),
        productId: p.id,
        variantId: item.variantId,
        change,
        stockAfter: stock,
        reason,
        createdAt: new Date().toISOString(),
      });
      return { ...p, variants, stock, sold: Math.max(0, p.sold - change) };
    });
  }
  return { ...db, products, inventoryLog: [...logs, ...db.inventoryLog].slice(0, 300) };
}

export const orderService = {
  async place(shipping: ShippingInfo, paymentMethod: PaymentMethod): Promise<Order> {
    const db = database.getSnapshot();
    const session = sessionStore.getSnapshot();
    const lines = resolveCart(session.cart, db);
    if (!lines.length) throw new Error("Your cart is empty.");
    const short = lines.find((l) => l.qty > l.available);
    if (short) {
      throw new Error(
        short.available ? `Only ${short.available} of ${short.product.name} left.` : `${short.product.name} just sold out.`,
      );
    }
    if (!db.settings.payments[paymentMethod]) throw new Error("That payment method is not available right now.");

    const email = shipping.email.trim().toLowerCase();
    const signedIn = db.customers.find((c) => c.id === session.customerId);
    const known = signedIn ?? db.customers.find((c) => c.phone === shipping.phone || (email && c.email === email));
    if (known?.status === "blocked") throw new Error("This account cannot place orders. Please contact support.");
    const customerId = known?.id ?? uid("c");

    const totals = cartTotals(lines, db, session.couponCode, shipping.area);
    const couponApplied = totals.couponResult?.ok ? session.couponCode.toUpperCase() : "";
    const createdAt = new Date().toISOString();
    const nextNumber = Math.max(10500, ...db.orders.map((o) => Number(o.id.split("-")[1]) || 0)) + 1;
    const order: Order = {
      id: `ZG-${nextNumber}`,
      customerId,
      shipping,
      items: lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        name: l.product.name,
        image: l.product.images[0],
        variantName: l.variantName,
        price: l.unitPrice,
        cost: l.product.costPrice,
        qty: l.qty,
      })),
      subtotal: totals.subtotal,
      discount: totals.discount,
      delivery: totals.delivery,
      total: totals.total,
      couponCode: couponApplied,
      paymentMethod,
      paid: false,
      status: "Pending",
      history: [{ status: "Pending", at: createdAt, note: "Order placed online" }],
      createdAt,
    };

    database.update((current) => {
      let next = moveStock(current, order.items, -1, `Order ${order.id}`);
      next = {
        ...next,
        orders: [order, ...next.orders],
        coupons: next.coupons.map((c) => (c.code === couponApplied ? { ...c, used: c.used + 1 } : c)),
        customers: known
          ? next.customers
          : [
              ...next.customers,
              {
                id: customerId,
                name: shipping.name,
                email,
                phone: shipping.phone,
                city: shipping.city,
                address: shipping.address,
                status: "active",
                joinedAt: createdAt,
              },
            ],
      };
      return withActivity(next, "order", `New order ${order.id} from ${shipping.name}`);
    });
    sessionStore.update((s) => ({ ...s, cart: [], couponCode: "", lastOrderId: order.id }));
    return order;
  },

  async setStatus(id: ID, status: OrderStatus, note = "") {
    database.update((db) => {
      const order = db.orders.find((o) => o.id === id);
      if (!order || order.status === status) return db;
      let next = db;
      if (releases(status) && !releases(order.status)) next = moveStock(next, order.items, 1, `${order.id} ${status.toLowerCase()}`);
      if (!releases(status) && releases(order.status)) next = moveStock(next, order.items, -1, `${order.id} reopened`);
      const updated: Order = {
        ...order,
        status,
        paid: status === "Delivered" ? true : releases(status) ? false : order.paid,
        history: [...order.history, { status, at: new Date().toISOString(), note: note || `Marked as ${status.toLowerCase()}` }],
      };
      next = { ...next, orders: next.orders.map((o) => (o.id === id ? updated : o)) };
      return withActivity(next, "order", `${order.id} moved to ${status}`);
    });
  },
};
