"use client";

import { Info, Lock, ShoppingBag } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { PageLoader } from "@/components/shared/brand-loader";
import { Field } from "@/components/shared/field";
import { PaymentBadge } from "@/components/shared/payment-logos";
import { ProductImage } from "@/components/shared/product-image";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CITIES, PAYMENT_LABELS } from "@/constants";
import { cartKeys, orderKeys } from "@/hooks/queries/keys";
import { useSelectedCart } from "@/hooks/queries/use-cart";
import { useStoreSettings } from "@/hooks/queries/use-storefront";
import { useCurrentCustomer } from "@/hooks/use-store";
import { ApiError, getApiErrorMessage } from "@/lib/api/errors";
import { money } from "@/lib/format";
import { setPlacedOrder } from "@/lib/placed-order";
import { cn } from "@/lib/utils";
import { type Errors, focusFirstError, isBdPhone, isEmail, normalisePhone } from "@/lib/validate";
import { ordersApi } from "@/services/api/orders";
import type { Customer, DeliveryArea, PaymentMethod, ShippingInfo } from "@/types";
import { CouponForm } from "./coupon-form";
import { PageHeading } from "./listing-views";
import { TotalRows } from "./order-parts";

function CheckoutForm({ customer, only }: { customer: Customer | null; only: string | null }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: settings } = useStoreSettings();
  const [form, setForm] = useState<ShippingInfo>({
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    email: customer?.email ?? "",
    address: customer?.address ?? "",
    // A new account has a blank (not missing) city, so fall back on any empty value.
    city: customer?.city || "Dhaka",
    area: !customer?.city || customer.city === "Dhaka" ? "inside" : "outside",
    note: "",
  });
  const enabledPayments = settings
    ? (Object.keys(PAYMENT_LABELS) as PaymentMethod[]).filter((m) => settings.payments[m])
    : (["cod"] as PaymentMethod[]);
  const [chosen, setChosen] = useState<PaymentMethod>("cod");
  const method = enabledPayments.includes(chosen) ? chosen : enabledPayments[0];
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Errors<ShippingInfo> & { terms?: string }>({});
  const [busy, setBusy] = useState(false);
  const cart = useSelectedCart(form.area, only);
  const later = cart.allLines.length - cart.lines.length;
  // One idempotency key per checkout attempt; a retry after a network hiccup reuses it so
  // the backend returns the same order instead of creating a duplicate.
  const idempotencyKey = useRef<string | null>(null);

  const set = <K extends keyof ShippingInfo>(key: K, value: ShippingInfo[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const next: typeof errors = {};
    if (form.name.trim().length < 3) next.name = "Enter your full name.";
    if (!isBdPhone(form.phone)) next.phone = "Enter a valid Bangladeshi mobile number, e.g. 01712345678.";
    if (form.email && !isEmail(form.email)) next.email = "That email address does not look right.";
    if (form.address.trim().length < 10) next.address = "Include house, road and area so the courier can find you.";
    if (!agreed) next.terms = "Please accept the terms to continue.";
    setErrors(next);
    if (Object.keys(next).length) return focusFirstError(event.target as HTMLFormElement);
    if (!method) return void toast.error("No payment method is available. Please contact the store.");

    const shipping: ShippingInfo = {
      ...form,
      phone: normalisePhone(form.phone),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
    };
    idempotencyKey.current ??= crypto.randomUUID();

    setBusy(true);
    try {
      const { order, payment } = await ordersApi.checkout({
        shipping,
        paymentMethod: method,
        itemIds: cart.lines.map((l) => l.id),
        idempotencyKey: idempotencyKey.current,
      });
      setPlacedOrder(order, shipping.phone);
      // The server emptied the cart; drop the cached cart and refresh order lists.
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
      queryClient.invalidateQueries({ queryKey: orderKeys.all });

      // Online payment: hand off to the gateway when it gave us a redirect URL.
      if (method !== "cod" && payment?.redirectUrl) {
        window.location.href = payment.redirectUrl;
        return;
      }
      if (method !== "cod" && payment && payment.status !== "ok") {
        // Gateway unreachable (e.g. SSLCommerz not configured) — the order is saved; the
        // confirmation page lets the shopper retry payment.
        toast.warning(payment.message || "Payment could not start. Your order is saved; retry on the next page.");
      } else {
        toast.success(`Order ${order.id} placed`);
      }
      router.push(`/order-confirmation/${order.id}`);
    } catch (error) {
      // An earlier try did go through, with other items: show what is left and let the next
      // press order it. (Other errors keep the key, so a retry can never order twice.)
      if (error instanceof ApiError && error.code === "idempotency_key_reused") {
        idempotencyKey.current = null;
        queryClient.invalidateQueries({ queryKey: cartKeys.all });
      }
      toast.error(getApiErrorMessage(error, "Could not place the order."));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="space-y-6">
        <section className="rounded-2xl border p-5">
          <h2 className="font-extrabold">1. Delivery details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errors.name}>
              {(p) => <Input {...p} autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} />}
            </Field>
            <Field label="Mobile number" error={errors.phone}>
              {(p) => <Input {...p} type="tel" autoComplete="tel" placeholder="01XXXXXXXXX" value={form.phone} onChange={(e) => set("phone", e.target.value)} />}
            </Field>
            <Field label="Email (optional)" error={errors.email} className="sm:col-span-2">
              {(p) => <Input {...p} type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />}
            </Field>
            <Field label="Street address" error={errors.address} className="sm:col-span-2">
              {(p) => <Textarea {...p} autoComplete="street-address" rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} />}
            </Field>
            <Field label="City / District">
              {(p) => (
                <Select
                  value={form.city}
                  onValueChange={(city) => setForm((f) => ({ ...f, city, area: city === "Dhaka" ? "inside" : "outside" }))}
                >
                  <SelectTrigger {...p} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CITIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
            <Field label="Delivery area">
              {(p) => (
                <Select value={form.area} onValueChange={(v) => set("area", v as DeliveryArea)}>
                  <SelectTrigger {...p} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="inside">Inside Dhaka · {money(settings?.delivery.inside ?? 70)}</SelectItem>
                    <SelectItem value="outside">Outside Dhaka · {money(settings?.delivery.outside ?? 130)}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </Field>
            <Field label="Order note (optional)" className="sm:col-span-2">
              {(p) => <Input {...p} value={form.note} onChange={(e) => set("note", e.target.value)} placeholder="Landmark or preferred delivery time" />}
            </Field>
          </div>
        </section>

        <fieldset className="rounded-2xl border p-5">
          <legend className="sr-only">Payment method</legend>
          <h2 className="font-extrabold">2. Payment method</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {enabledPayments.map((m) => (
              <label key={m} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/40", method === m ? "border-ink bg-muted" : "border-border")}>
                <input type="radio" name="payment" checked={method === m} onChange={() => setChosen(m)} className="size-4 accent-ink" />
                <PaymentBadge method={m} />
                <span className="text-sm font-semibold">{PAYMENT_LABELS[m]}</span>
              </label>
            ))}
          </div>
          {method !== "cod" && (
            <p className="mt-3 flex gap-2 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
              <Info className="size-4 shrink-0" />
              You&apos;ll be redirected to the secure payment gateway to complete payment.
            </p>
          )}
        </fieldset>
      </div>

      <aside className="space-y-4 self-start rounded-2xl border p-5 lg:sticky lg:top-44">
        <h2 className="font-extrabold">Your order</h2>
        <ul className="max-h-64 divide-y overflow-y-auto">
          {cart.lines.map((l) => (
            <li key={l.key} className="flex items-center gap-3 py-2.5">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-lg border">
                <ProductImage src={l.product.images[0]} alt="" sizes="48px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{l.product.name}</span>
                <span className="text-xs text-muted-foreground">
                  {l.variantName && `${l.variantName} · `}Qty {l.qty}
                </span>
              </span>
              <span className="text-sm font-bold tabular-nums">{money(l.unitPrice * l.qty)}</span>
            </li>
          ))}
        </ul>
        {later > 0 && !busy && (
          <p className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">
            {later} other {later === 1 ? "item stays" : "items stay"} in your cart for later.{" "}
            <Link href="/cart" className="font-semibold text-brand-ink hover:underline">
              Change
            </Link>
          </p>
        )}
        <CouponForm applied={cart.couponCode} result={cart.couponResult} itemIds={cart.lines.map((l) => l.id)} />
        <div className={cn("transition-opacity", cart.isUpdating && "opacity-50")} aria-busy={cart.isUpdating}>
          <TotalRows subtotal={cart.subtotal} discount={cart.discount} delivery={cart.delivery} total={cart.total} couponCode={cart.discount ? cart.couponCode : ""} />
        </div>
        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs">
            <Checkbox
              checked={agreed}
              aria-invalid={Boolean(errors.terms)}
              onCheckedChange={(v) => {
                setAgreed(v === true);
                setErrors((e) => ({ ...e, terms: undefined }));
              }}
            />
            <span>I agree to the terms and return policy.</span>
          </label>
          {errors.terms && <p className="mt-1 text-xs font-medium text-destructive">{errors.terms}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={busy || cart.isUpdating}>
          <Lock /> {busy ? "Placing order…" : `Place order · ${money(cart.total)}`}
        </Button>
      </aside>
    </form>
  );
}

export function CheckoutView() {
  const customer = useCurrentCustomer();
  const only = useSearchParams().get("item"); // set by "Buy now"
  const cart = useSelectedCart("inside", only);
  // Keeps the form on screen while the cart empties during redirect after ordering.
  const [started, setStarted] = useState(false);
  if (cart.isPending) return <PageLoader />;
  if (cart.lines.length && !started) setStarted(true);

  return (
    <div className="container-page py-6">
      <PageHeading title="Checkout" description={customer ? `Signed in as ${customer.name}.` : "No account needed."} />
      {cart.lines.length || started ? (
        <CheckoutForm key={customer?.id ?? "guest"} customer={customer} only={only} />
      ) : cart.allLines.length ? (
        <EmptyState icon={ShoppingBag} title="No items selected" description="Tick the items you want to buy now in your cart." action={{ label: "Go to cart", href: "/cart" }} />
      ) : (
        <EmptyState icon={ShoppingBag} title="Nothing to check out" description="Your cart is empty." action={{ label: "Browse products", href: "/products" }} />
      )}
    </div>
  );
}
