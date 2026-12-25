/** Raw cart response shapes from the API (camelCase on the wire). */

export interface ApiCartLine {
  id: number;
  productId: number;
  variantId: number | null;
  qty: number;
  name: string;
  slug: string;
  image: string;
  brandName: string;
  variantLabel: string;
  variantName: string;
  unitPrice: number;
  unitCompareAt: number | null;
  available: number;
  lineTotal: number;
}

export interface ApiCouponState {
  code: string;
  valid: boolean;
  message: string;
}

export interface ApiCart {
  cartToken: string | null;
  items: ApiCartLine[];
  coupon: ApiCouponState | null;
  area: string;
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  untilFreeDelivery: number;
  itemCount: number;
}
