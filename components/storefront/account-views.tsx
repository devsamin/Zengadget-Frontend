"use client";

import { Heart, LayoutDashboard, LogOut, Package, PackageSearch, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PageLoader } from "@/components/shared/brand-loader";
import { Field } from "@/components/shared/field";
import { EmptyState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { CITIES } from "@/constants";
import { useCancelOrder, useOrder, useOrders } from "@/hooks/queries/use-orders";
import { useWishlist } from "@/hooks/queries/use-wishlist";
import { useAuth } from "@/hooks/use-auth";
import { useCurrentCustomer } from "@/hooks/use-store";
import { run } from "@/lib/feedback";
import { formatDate, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { isBdPhone, isEmail, normalisePhone } from "@/lib/validate";
import { authApi } from "@/services/api/auth";
import type { OrderRow } from "@/services/api/orders";
import type { Customer } from "@/types";
import { OrderSummaryCard, OrderTimeline } from "./order-parts";

const LINKS = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/orders", label: "Order history", icon: Package },
  { href: "/account/profile", label: "Profile", icon: User },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoading, logout } = useAuth();
  const customer = useCurrentCustomer();
  if (isLoading) return <PageLoader />;
  if (!customer) {
    return (
      <div className="container-page py-10">
        <EmptyState icon={User} title="Sign in to see your account" description="View orders, update details and manage your wishlist." action={{ label: "Sign in", href: "/login" }} />
      </div>
    );
  }
  return (
    <div className="container-page grid gap-6 py-8 lg:grid-cols-[15rem_1fr]">
      <aside className="self-start rounded-2xl border p-3">
        <div className="px-3 py-2">
          <p className="font-bold">{customer.name}</p>
          <p className="truncate text-xs text-muted-foreground">{customer.email}</p>
        </div>
        <nav className="no-scrollbar mt-2 flex gap-1 overflow-x-auto lg:flex-col" aria-label="Account">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = href === "/account" ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold", active ? "bg-brand text-ink" : "hover:bg-muted")}>
                <Icon className="size-4" /> {label}
              </Link>
            );
          })}
          <button type="button" onClick={() => logout()} className="flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-muted">
            <LogOut className="size-4" /> Sign out
          </button>
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function OrderList({ orders }: { orders: OrderRow[] }) {
  if (!orders.length) {
    return <EmptyState icon={PackageSearch} title="No orders yet" description="Your orders will appear here." action={{ label: "Start shopping", href: "/products" }} />;
  }
  return (
    <ul className="space-y-3">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/account/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border p-4 transition hover:border-brand hover:shadow-card">
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{o.id}</span>
              <span className="line-clamp-1 text-xs text-muted-foreground">
                {formatDate(o.createdAt)} · {o.summary}
              </span>
            </span>
            <StatusBadge status={o.status} />
            <span className="w-24 text-right font-extrabold tabular-nums">{money(o.total)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const IN_PROGRESS = new Set(["Pending", "Confirmed", "Processing", "Shipped"]);

export function AccountOverview() {
  const customer = useCurrentCustomer();
  const { data, isPending } = useOrders(1);
  const orders = data?.orders ?? [];
  const wishlistCount = useWishlist().ids.size;
  // Stats reflect the most recent page of orders; "Total orders" is the authoritative count.
  const stats = [
    ["Orders", String(data?.count ?? 0)],
    ["In progress", String(orders.filter((o) => IN_PROGRESS.has(o.status)).length)],
    ["Total spent", money(orders.filter((o) => o.status !== "Cancelled" && o.status !== "Returned").reduce((s, o) => s + o.total, 0))],
    ["Wishlist", String(wishlistCount)],
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Hello, {customer?.name.split(" ")[0]}</h1>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl border p-4">
            <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-xl font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
      <section>
        <h2 className="mb-3 font-bold">Recent orders</h2>
        {isPending ? <Skeleton className="h-40 w-full rounded-2xl" /> : <OrderList orders={orders.slice(0, 3)} />}
      </section>
    </div>
  );
}

export function AccountOrders() {
  const { data, isPending } = useOrders(1);
  if (isPending) return <PageLoader />;
  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">Order history</h1>
      <OrderList orders={data?.orders ?? []} />
    </div>
  );
}

export function AccountOrderDetail({ id }: { id: string }) {
  const { data: order, isPending, isError } = useOrder(id);
  const cancel = useCancelOrder();
  if (isPending) return <PageLoader />;
  if (isError || !order) return <EmptyState icon={PackageSearch} title="Order not found" action={{ label: "Back to orders", href: "/account/orders" }} />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">Order {order.id}</h1>
        <StatusBadge status={order.status} />
      </div>
      <div className="rounded-2xl border p-5">
        <OrderTimeline order={order} />
      </div>
      <OrderSummaryCard order={order} />
      {order.canCancel && (
        <Button variant="destructive" disabled={cancel.isPending} onClick={() => run(() => cancel.mutateAsync(order.id), "Order cancelled")}>
          {cancel.isPending ? "Cancelling…" : "Cancel order"}
        </Button>
      )}
    </div>
  );
}

function ProfileForm({ customer }: { customer: Customer }) {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState(customer);
  const [errors, setErrors] = useState<{ name?: string; email?: string; phone?: string }>({});
  return (
    <form
      noValidate
      className="grid gap-4 rounded-2xl border p-5 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const next: typeof errors = {};
        if (form.name.trim().length < 3) next.name = "Enter your full name.";
        if (!isEmail(form.email)) next.email = "Enter a valid email address.";
        if (!isBdPhone(form.phone)) next.phone = "Enter a valid mobile number.";
        setErrors(next);
        if (Object.keys(next).length) return;
        // Email is read-only on the account; only name/phone/city/address are updatable.
        const ok = await run(
          () => authApi.updateProfile({ name: form.name.trim(), phone: normalisePhone(form.phone), city: form.city, address: form.address }),
          "Profile updated",
        );
        if (ok) refreshUser();
      }}
    >
      <Field label="Full name" error={errors.name}>
        {(p) => <Input {...p} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
      </Field>
      <Field label="Mobile number" error={errors.phone}>
        {(p) => <Input {...p} type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(p) => <Input {...p} type="email" value={form.email} readOnly disabled className="disabled:opacity-70" />}
      </Field>
      <Field label="City / District">
        {(p) => (
          <Select value={form.city} onValueChange={(city) => setForm({ ...form, city })}>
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
      <Field label="Default delivery address" className="sm:col-span-2">
        {(p) => <Textarea {...p} rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />}
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg">
          Save changes
        </Button>
      </div>
    </form>
  );
}

const NO_PASSWORDS = { currentPassword: "", newPassword: "", newPasswordConfirm: "" };

function PasswordForm() {
  const [form, setForm] = useState(NO_PASSWORDS);
  const [busy, setBusy] = useState(false);
  const fields = [
    ["currentPassword", "Current password", "current-password"],
    ["newPassword", "New password", "new-password"],
    ["newPasswordConfirm", "Confirm new password", "new-password"],
  ] as const;
  return (
    <form
      className="grid gap-4 rounded-2xl border p-5 sm:grid-cols-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        // The API checks the rules (length, common passwords, match) and signs out other devices.
        if (await run(() => authApi.changePassword(form), "Password changed")) setForm(NO_PASSWORDS);
        setBusy(false);
      }}
    >
      {fields.map(([key, label, autoComplete]) => (
        <Field key={key} label={label}>
          {(p) => <Input {...p} type="password" required autoComplete={autoComplete} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}
        </Field>
      ))}
      <div className="sm:col-span-3">
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? "Saving…" : "Change password"}
        </Button>
      </div>
    </form>
  );
}

export function AccountProfile() {
  const customer = useCurrentCustomer();
  if (!customer) return null;
  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">Profile</h1>
      <ProfileForm key={customer.id} customer={customer} />
      <h2 className="mt-8 mb-4 text-xl font-extrabold">Change password</h2>
      <PasswordForm />
    </div>
  );
}
