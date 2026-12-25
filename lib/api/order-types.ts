/** Raw order/checkout/payment response shapes from the API (camelCase on the wire). */

import type { OrderStatus, PaymentMethod } from "@/types";

export interface ApiOrderItem {
  productId: number | null;
  variantId: number | null;
  name: string;
  image: string;
  variantName: string;
  price: number;
  qty: number;
  lineTotal: number;
}

export interface ApiOrderShipping {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  area: string;
  note: string;
}

export interface ApiOrderEvent {
  status: string;
  at: string;
  note: string;
}

export interface ApiOrder {
  /** The order number, e.g. "ZG-10501" — used as the route param everywhere. */
  id: string;
  customerId: string;
  shipping: ApiOrderShipping;
  items: ApiOrderItem[];
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  couponCode: string;
  paymentMethod: PaymentMethod;
  paid: boolean;
  paymentStatus: string | null;
  status: OrderStatus;
  history: ApiOrderEvent[];
  canCancel: boolean;
  createdAt: string;
}

/** List-row shape for account order history (paginated). */
export interface ApiOrderSummary {
  id: string;
  customerId: string;
  customerName: string;
  phone: string;
  city: string;
  itemCount: number;
  firstItem: { name?: string; image?: string } | null;
  total: number;
  paymentMethod: PaymentMethod;
  paid: boolean;
  status: OrderStatus;
  createdAt: string;
}

/** Public tracking: status + items only, no address/email. */
export interface ApiTrackedOrder {
  id: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paid: boolean;
  items: ApiOrderItem[];
  total: number;
  history: ApiOrderEvent[];
  createdAt: string;
}

export interface ApiPaymentStart {
  status: string;
  redirectUrl: string | null;
  message: string;
}

export interface ApiCheckoutResponse {
  order: ApiOrder;
  payment: ApiPaymentStart | null;
}

export interface ApiPaymentStatus {
  orderNumber: string;
  paid: boolean;
  orderStatus: string;
  paymentStatus: string | null;
  total: number;
}
