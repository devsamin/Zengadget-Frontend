import type { CartLine, Coupon, Database, DeliveryArea, ProductView } from "@/types";
import { storefrontProducts } from "./catalog";
import { money } from "./format";

export interface ResolvedLine extends CartLine {
  key: string;
  product: ProductView;
  variantName: string;
  unitPrice: number;
  unitCompareAt: number | null;
  available: number;
}

export function resolveCart(cart: CartLine[], db: Database): ResolvedLine[] {
  const products = new Map(storefrontProducts(db).map((p) => [p.id, p]));
  return cart.flatMap((line) => {
    const product = products.get(line.productId);
    if (!product) return [];
    const variant = product.variants.find((v) => v.id === line.variantId);
    if (product.variants.length && !variant) return [];
    const delta = variant?.priceDelta ?? 0;
    return [
      {
        ...line,
        key: `${line.productId}:${line.variantId ?? ""}`,
        product,
        variantName: variant?.name ?? "",
        unitPrice: product.price + delta,
        unitCompareAt: product.compareAt ? product.compareAt + delta : null,
        available: variant ? variant.stock : product.stock,
      },
    ];
  });
}

export function evaluateCoupon(coupon: Coupon | undefined, subtotal: number) {
  const fail = (message: string) => ({ ok: false as const, discount: 0, message });
  if (!coupon) return fail("That coupon code does not exist.");
  if (!coupon.active) return fail("This coupon is no longer active.");
  if (new Date(`${coupon.expiresAt}T23:59:59+06:00`).getTime() < Date.now()) return fail("This coupon has expired.");
  if (subtotal < coupon.minSpend) return fail(`Spend at least ${money(coupon.minSpend)} to use this coupon.`);
  let discount = coupon.type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  if (coupon.type === "percent" && coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(Math.round(discount), subtotal);
  return { ok: true as const, discount, message: `${coupon.code} applied: you save ${money(discount)}.` };
}

export function cartTotals(lines: ResolvedLine[], db: Database, couponCode: string, area: DeliveryArea) {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const coupon = couponCode ? db.coupons.find((c) => c.code === couponCode.toUpperCase()) : undefined;
  const couponResult = couponCode ? evaluateCoupon(coupon, subtotal) : null;
  const discount = couponResult?.discount ?? 0;
  const { inside, outside, freeThreshold } = db.settings.delivery;
  const free = freeThreshold > 0 && subtotal >= freeThreshold;
  const delivery = !lines.length || free ? 0 : area === "inside" ? inside : outside;
  return {
    subtotal,
    discount,
    delivery,
    total: subtotal - discount + delivery,
    couponResult,
    untilFreeDelivery: free || freeThreshold <= 0 ? 0 : freeThreshold - subtotal,
    itemCount: lines.reduce((sum, l) => sum + l.qty, 0),
  };
}
