import { apiRequest } from "@/lib/api/client";
import type { ApiCart, ApiCartLine } from "@/lib/api/cart-types";
import type { DeliveryArea } from "@/types";

/** A cart line in the shape the existing cart UI renders. `product` carries just the
 * fields the components read (slug/name/image/variantLabel); the server resolves the rest. */
export interface CartLineView {
  /** Server line id — the handle for setQty / remove. */
  id: number;
  key: string;
  productId: string;
  variantId: string | null;
  qty: number;
  variantName: string;
  unitPrice: number;
  unitCompareAt: number | null;
  available: number;
  lineTotal: number;
  product: {
    slug: string;
    name: string;
    images: string[];
    brandName: string;
    variantLabel: string;
  };
}

/** The cart as the UI consumes it: resolved lines plus server-computed totals and coupon. */
export interface CartState {
  lines: CartLineView[];
  couponCode: string;
  couponResult: { ok: boolean; message: string } | null;
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  untilFreeDelivery: number;
  itemCount: number;
  area: DeliveryArea;
}

function mapLine(l: ApiCartLine): CartLineView {
  return {
    id: l.id,
    key: String(l.id),
    productId: String(l.productId),
    variantId: l.variantId === null ? null : String(l.variantId),
    qty: l.qty,
    variantName: l.variantName,
    unitPrice: l.unitPrice,
    unitCompareAt: l.unitCompareAt,
    available: l.available,
    lineTotal: l.lineTotal,
    product: {
      slug: l.slug,
      name: l.name,
      images: [l.image],
      brandName: l.brandName,
      variantLabel: l.variantLabel,
    },
  };
}

export function mapCart(c: ApiCart): CartState {
  return {
    lines: c.items.map(mapLine),
    couponCode: c.coupon?.code ?? "",
    couponResult: c.coupon ? { ok: c.coupon.valid, message: c.coupon.message } : null,
    subtotal: c.subtotal,
    discount: c.discount,
    delivery: c.delivery,
    total: c.total,
    untilFreeDelivery: c.untilFreeDelivery,
    itemCount: c.itemCount,
    area: (c.area as DeliveryArea) ?? "inside",
  };
}

/** Cart/checkout calls carry the guest X-Cart-Token (and the bearer when signed in). */
const cartOpts = (area: DeliveryArea) => ({ cartToken: true, params: { area } });

export const cartApi = {
  async get(area: DeliveryArea = "inside"): Promise<CartState> {
    const data = await apiRequest<ApiCart>("/cart/", cartOpts(area));
    return mapCart(data);
  },

  /** The cart as if it held only these lines: exact totals for what is being bought now. */
  async preview(itemIds: number[], area: DeliveryArea = "inside"): Promise<CartState> {
    const data = await apiRequest<ApiCart>("/cart/", { cartToken: true, params: { area, items: itemIds.join(",") } });
    return mapCart(data);
  },

  async add(productId: string, variantId: string | null, qty: number, area: DeliveryArea = "inside"): Promise<CartState> {
    const data = await apiRequest<ApiCart>("/cart/items/", {
      method: "POST",
      body: { productId: Number(productId), variantId: variantId === null ? null : Number(variantId), qty },
      ...cartOpts(area),
    });
    return mapCart(data);
  },

  async setQty(itemId: number, qty: number, area: DeliveryArea = "inside"): Promise<CartState> {
    const data = await apiRequest<ApiCart>(`/cart/items/${itemId}/`, {
      method: "PATCH",
      body: { qty },
      ...cartOpts(area),
    });
    return mapCart(data);
  },

  async remove(itemId: number, area: DeliveryArea = "inside"): Promise<CartState> {
    // DELETE returns 204, so read the cart back for authoritative totals.
    await apiRequest<void>(`/cart/items/${itemId}/`, { method: "DELETE", ...cartOpts(area) });
    return this.get(area);
  },

  async clear(area: DeliveryArea = "inside"): Promise<CartState> {
    await apiRequest<void>("/cart/", { method: "DELETE", ...cartOpts(area) });
    return this.get(area);
  },

  /** `itemIds`: the lines being bought, which the coupon's minimum spend is checked against. */
  async applyCoupon(code: string, itemIds: number[], area: DeliveryArea = "inside"): Promise<CartState> {
    const data = await apiRequest<ApiCart>("/cart/coupon/", {
      method: "PUT",
      body: { code: code.trim().toUpperCase(), itemIds },
      ...cartOpts(area),
    });
    return mapCart(data);
  },

  async removeCoupon(area: DeliveryArea = "inside"): Promise<CartState> {
    await apiRequest<void>("/cart/coupon/", { method: "DELETE", ...cartOpts(area) });
    return this.get(area);
  },

  /** Move the guest cart's lines into the account cart. Call right after login. */
  async merge(area: DeliveryArea = "inside"): Promise<CartState> {
    const data = await apiRequest<ApiCart>("/cart/merge/", { method: "POST", ...cartOpts(area) });
    return mapCart(data);
  },
};
