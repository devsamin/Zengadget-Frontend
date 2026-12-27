import { apiRequest } from "@/lib/api/client";
import type {
  ApiCheckoutResponse,
  ApiOrder,
  ApiOrderItem,
  ApiOrderSummary,
  ApiPaymentStart,
  ApiTrackedOrder,
} from "@/lib/api/order-types";
import type { Paginated } from "@/lib/api/types";
import type { DeliveryArea, Order, OrderItem, OrderStatus, PaymentMethod, ShippingInfo } from "@/types";

/** The UI Order, plus the server flags the account/confirmation views need. */
export interface OrderView extends Order {
  canCancel: boolean;
  paymentStatus: string | null;
}

/** A compact order row for history lists (what the account list renders). */
export interface OrderRow {
  id: string;
  total: number;
  itemCount: number;
  summary: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paid: boolean;
  createdAt: string;
}

function mapItem(i: ApiOrderItem): OrderItem {
  return {
    productId: i.productId === null ? "" : String(i.productId),
    variantId: i.variantId === null ? null : String(i.variantId),
    name: i.name,
    image: i.image,
    variantName: i.variantName,
    price: i.price,
    cost: 0, // per-item cost is admin-only; the storefront never shows it.
    qty: i.qty,
  };
}

export function mapOrder(o: ApiOrder): OrderView {
  return {
    id: o.id,
    customerId: o.customerId,
    shipping: {
      name: o.shipping.name,
      phone: o.shipping.phone,
      email: o.shipping.email,
      address: o.shipping.address,
      city: o.shipping.city,
      area: (o.shipping.area as DeliveryArea) ?? "inside",
      note: o.shipping.note,
    },
    items: o.items.map(mapItem),
    subtotal: o.subtotal,
    discount: o.discount,
    delivery: o.delivery,
    total: o.total,
    couponCode: o.couponCode,
    paymentMethod: o.paymentMethod,
    paid: o.paid,
    status: o.status,
    history: o.history.map((h) => ({ status: h.status as OrderStatus, at: h.at, note: h.note })),
    createdAt: o.createdAt,
    canCancel: o.canCancel,
    paymentStatus: o.paymentStatus,
  };
}

/** A tracked order has no address/email; fill the shipping blanks the UI reads. */
export function mapTracked(o: ApiTrackedOrder): OrderView {
  return {
    id: o.id,
    customerId: "",
    shipping: { name: "", phone: "", email: "", address: "", city: "", area: "inside", note: "" },
    items: o.items.map(mapItem),
    subtotal: o.total,
    discount: 0,
    delivery: 0,
    total: o.total,
    couponCode: "",
    paymentMethod: o.paymentMethod,
    paid: o.paid,
    status: o.status,
    history: o.history.map((h) => ({ status: h.status as OrderStatus, at: h.at, note: h.note })),
    createdAt: o.createdAt,
    canCancel: false,
    paymentStatus: null,
  };
}

function mapRow(o: ApiOrderSummary): OrderRow {
  const first = o.firstItem?.name ?? "";
  const extra = o.itemCount > 1 ? ` +${o.itemCount - 1} more` : "";
  return {
    id: o.id,
    total: o.total,
    itemCount: o.itemCount,
    summary: first ? `${first}${extra}` : `${o.itemCount} item${o.itemCount === 1 ? "" : "s"}`,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paid: o.paid,
    createdAt: o.createdAt,
  };
}

export interface OrderPage {
  orders: OrderRow[];
  count: number;
  totalPages: number;
  page: number;
}

export interface CheckoutResult {
  order: OrderView;
  payment: ApiPaymentStart | null;
}

export const ordersApi = {
  /** Order the given cart lines; the rest stay in the cart. Idempotency-Key makes a retry return the same order. */
  async checkout(
    input: { shipping: ShippingInfo; paymentMethod: PaymentMethod; itemIds: number[]; idempotencyKey: string },
  ): Promise<CheckoutResult> {
    const data = await apiRequest<ApiCheckoutResponse>("/checkout/", {
      method: "POST",
      body: { shipping: input.shipping, paymentMethod: input.paymentMethod, itemIds: input.itemIds },
      cartToken: true,
      headers: { "Idempotency-Key": input.idempotencyKey },
    });
    return { order: mapOrder(data.order), payment: data.payment };
  },

  async list(page = 1, pageSize = 20): Promise<OrderPage> {
    const data = await apiRequest<Paginated<ApiOrderSummary>>("/orders/", { params: { page, pageSize } });
    return { orders: data.results.map(mapRow), count: data.count, totalPages: data.totalPages, page: data.page };
  },

  async get(number: string): Promise<OrderView> {
    const data = await apiRequest<ApiOrder>(`/orders/${encodeURIComponent(number)}/`);
    return mapOrder(data);
  },

  async cancel(number: string): Promise<OrderView> {
    const data = await apiRequest<ApiOrder>(`/orders/${encodeURIComponent(number)}/cancel/`, { method: "POST" });
    return mapOrder(data);
  },

  async track(orderNumber: string, phone: string): Promise<OrderView> {
    const data = await apiRequest<ApiTrackedOrder>("/orders/track/", {
      method: "POST",
      body: { orderNumber, phone },
      auth: false,
    });
    return mapTracked(data);
  },
};
