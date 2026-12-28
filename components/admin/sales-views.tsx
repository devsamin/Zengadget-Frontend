"use client";

import { Ban, Eye, Mail, MapPin, PackageSearch, Phone, Printer, ShieldCheck, UserPlus, UserX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Confirm } from "@/components/shared/confirm-button";
import { Field } from "@/components/shared/field";
import { StatusBadge } from "@/components/shared/status-badge";
import { OrderItems, OrderTimeline, TotalRows } from "@/components/storefront/order-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ORDER_STATUSES, PAYMENT_LABELS } from "@/constants";
import { useAdminAction, useAdminCustomer, useAdminCustomers, useAdminOrder, useAdminOrders } from "@/hooks/queries/use-admin";
import { formatDate, formatDateTime, initials, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { adminSales, type AdminCustomer, type AdminOrderRow } from "@/services/api/admin";
import type { OrderStatus } from "@/types";
import { useRole } from "./access";
import { type Column, DataTable } from "./data-table";
import { combine, Load } from "./load";
import { InviteDialog, roleLabel } from "./staff-view";
import { PageHeader, Panel, SelectBox, StatCard } from "./ui-kit";

const orderColumns: Column<AdminOrderRow>[] = [
  {
    key: "id",
    header: "Order",
    sort: (o) => o.id,
    cell: (o) => (
      <Link href={`/admin/orders/${o.id}`} className="font-bold whitespace-nowrap hover:text-brand-ink">
        {o.id}
      </Link>
    ),
  },
  { key: "date", header: "Date", sort: (o) => o.createdAt, cell: (o) => <span className="whitespace-nowrap">{formatDate(o.createdAt)}</span> },
  {
    key: "customer",
    header: "Customer",
    sort: (o) => o.customerName,
    cell: (o) => (
      <span className="whitespace-nowrap">
        <span className="block font-semibold">{o.customerName}</span>
        <span className="text-xs text-muted-foreground">{o.city}</span>
      </span>
    ),
  },
  { key: "items", header: "Items", align: "right", cell: (o) => o.itemCount },
  { key: "total", header: "Total", align: "right", sort: (o) => o.total, cell: (o) => <span className="font-bold">{money(o.total)}</span> },
  {
    key: "payment",
    header: "Payment",
    cell: (o) => (
      <span className="whitespace-nowrap">
        <span className="block text-xs">{PAYMENT_LABELS[o.paymentMethod]}</span>
        <span className={cn("text-xs font-semibold", o.paid ? "text-emerald-700" : "text-muted-foreground")}>{o.paid ? "Paid" : "Unpaid"}</span>
      </span>
    ),
  },
  { key: "status", header: "Status", sort: (o) => ORDER_STATUSES.indexOf(o.status), cell: (o) => <StatusBadge status={o.status} /> },
  {
    key: "actions",
    header: "",
    align: "right",
    cell: (o) => (
      <Button asChild variant="ghost" size="icon-sm">
        <Link href={`/admin/orders/${o.id}`} aria-label={`View order ${o.id}`}>
          <Eye />
        </Link>
      </Button>
    ),
  },
];

export function OrdersAdmin() {
  return <Load query={useAdminOrders()}>{(orders) => <Orders orders={orders} />}</Load>;
}

function Orders({ orders }: { orders: AdminOrderRow[] }) {
  const [status, setStatus] = useState<OrderStatus | "All">("All");
  const sorted = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const rows = status === "All" ? sorted : sorted.filter((o) => o.status === status);

  return (
    <>
      <PageHeader title="Orders" description="Review orders and move them through fulfilment." />
      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto" role="group" aria-label="Filter by status">
        {(["All", ...ORDER_STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            aria-pressed={status === s}
            className={cn("flex shrink-0 cursor-pointer items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-sm font-semibold", status === s && "border-ink bg-ink text-white")}
          >
            {s}
            <span className="text-xs opacity-60">{s === "All" ? orders.length : orders.filter((o) => o.status === s).length}</span>
          </button>
        ))}
      </div>
      <DataTable
        key={status}
        rows={rows}
        columns={orderColumns}
        rowKey={(o) => o.id}
        searchText={(o) => `${o.id} ${o.customerName} ${o.phone} ${o.city}`}
        searchPlaceholder="Search order number, customer or phone"
        emptyTitle={`No ${status.toLowerCase()} orders`}
      />
    </>
  );
}

type OrderDetail = Awaited<ReturnType<typeof adminSales.order>>;

export function OrderDetailAdmin({ id }: { id: string }) {
  return (
    <Load query={useAdminOrder(id)} notFound={{ icon: PackageSearch, title: "Order not found", action: { label: "Back to orders", href: "/admin/orders" } }}>
      {(order) => <OrderPanel key={order.id} order={order} />}
    </Load>
  );
}

function OrderPanel({ order }: { order: OrderDetail }) {
  const act = useAdminAction();
  const [note, setNote] = useState("");

  const update = async (status: OrderStatus) => {
    if (await act(() => adminSales.setStatus(order.id, status, note.trim()), `Order marked ${status.toLowerCase()}`)) setNote("");
  };

  return (
    <>
      <PageHeader title={`Order ${order.id}`} description={`Placed ${formatDateTime(order.createdAt)}`}>
        <StatusBadge status={order.status} className="self-center px-3 py-1 text-sm" />
        <Button variant="outline" className="h-10 print:hidden" onClick={() => window.print()}>
          <Printer /> Print
        </Button>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <Panel title="Progress">
            <OrderTimeline order={order} />
          </Panel>
          <Panel title="Ordered products">
            <OrderItems order={order} />
            <div className="mt-2 ml-auto max-w-xs border-t pt-4">
              <TotalRows {...order} />
            </div>
          </Panel>
          <Panel title="History">
            <ol className="space-y-3">
              {[...order.history].reverse().map((h, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />
                  <div>
                    <p className="text-sm font-semibold">
                      {h.status} <span className="font-normal text-muted-foreground">· {formatDateTime(h.at)}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{h.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-4 print:hidden">
          <Panel title="Update status" description="Cancelling or returning puts the stock back.">
            <div className="space-y-3">
              <Field label="Note (optional)">{(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Courier tracking number" />}</Field>
              <Field label="Status">
                {(p) => <SelectBox {...p} value={order.status} onChange={(v) => v !== order.status && update(v as OrderStatus)} options={[order.status, ...order.allowedStatuses].map((s) => ({ value: s, label: s }))} />}
              </Field>
            </div>
          </Panel>
          <Panel title="Customer">
            <p className="font-bold">{order.shipping.name}</p>
            <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <Phone className="size-4" /> {order.shipping.phone}
              </li>
              {order.shipping.email && (
                <li className="flex gap-2 break-all">
                  <Mail className="size-4 shrink-0" /> {order.shipping.email}
                </li>
              )}
            </ul>
            <Link href={`/admin/customers/${order.customerId}`} className="mt-3 inline-block text-sm font-semibold text-brand-ink hover:underline">
              View profile
            </Link>
          </Panel>
          <Panel title="Shipping">
            <p className="flex gap-2 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0" />
              {order.shipping.address}, {order.shipping.city} ({order.shipping.area === "inside" ? "inside" : "outside"} Dhaka)
            </p>
            {order.shipping.note && <p className="mt-2 rounded-lg bg-muted p-2 text-xs">Note: {order.shipping.note}</p>}
          </Panel>
          <Panel title="Payment">
            <p className="text-sm">{PAYMENT_LABELS[order.paymentMethod]}</p>
            <p className={cn("text-sm font-bold", order.paid ? "text-emerald-700" : "text-amber-700")}>{order.paid ? "Paid" : "Payment pending"}</p>
          </Panel>
        </div>
      </div>
    </>
  );
}

export function CustomersAdmin() {
  return <Load query={useAdminCustomers()}>{(customers) => <Customers customers={customers} />}</Load>;
}

function Customers({ customers }: { customers: AdminCustomer[] }) {
  const rows = [...customers].sort((a, b) => b.totalSpent - a.totalSpent);

  const columns: Column<AdminCustomer>[] = [
    {
      key: "name",
      header: "Customer",
      sort: (c) => c.name,
      cell: (c) => (
        <div className="flex min-w-52 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-ink">{initials(c.name)}</span>
          <span>
            <Link href={`/admin/customers/${c.id}`} className="block font-semibold hover:text-brand-ink">
              {c.name}
            </Link>
            <span className="text-xs text-muted-foreground">{c.isGuest ? [c.city, "Guest"].filter(Boolean).join(" · ") : c.city}</span>
          </span>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      cell: (c) => (
        <span className="whitespace-nowrap">
          <span className="block text-sm">{c.phone}</span>
          <span className="text-xs text-muted-foreground">{c.email}</span>
        </span>
      ),
    },
    { key: "orders", header: "Orders", align: "right", sort: (c) => c.ordersCount, cell: (c) => c.ordersCount },
    { key: "spent", header: "Total spent", align: "right", sort: (c) => c.totalSpent, cell: (c) => <span className="font-bold">{money(c.totalSpent)}</span> },
    { key: "joined", header: "Joined", sort: (c) => c.joinedAt, cell: (c) => <span className="whitespace-nowrap">{formatDate(c.joinedAt)}</span> },
    { key: "status", header: "Status", sort: (c) => c.status, cell: (c) => <StatusBadge status={c.status} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (c) => (
        <Button asChild variant="ghost" size="icon-sm">
          <Link href={`/admin/customers/${c.id}`} aria-label={`View ${c.name}`}>
            <Eye />
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Customers" description={`${customers.length} people have shopped or signed up.`} />
      <DataTable rows={rows} columns={columns} rowKey={(c) => c.id} searchText={(c) => `${c.name} ${c.email} ${c.phone} ${c.city}`} searchPlaceholder="Search name, email, phone or city" />
    </>
  );
}

export function CustomerDetailAdmin({ id }: { id: string }) {
  const query = combine(useAdminCustomer(id), useAdminOrders({ customer: id }));
  return (
    <Load query={query} notFound={{ icon: UserX, title: "Customer not found", action: { label: "Back to customers", href: "/admin/customers" } }}>
      {([customer, orders]) => <CustomerPanel customer={customer} orders={orders} />}
    </Load>
  );
}

function CustomerPanel({ customer, orders }: { customer: AdminCustomer; orders: AdminOrderRow[] }) {
  const act = useAdminAction();
  const isAdmin = useRole()("admin");
  const [inviting, setInviting] = useState(false);
  const blocked = customer.status === "blocked";
  // Colleagues who also shop are managed under Staff accounts; the API refuses to block them here.
  const team = customer.accountRole && customer.accountRole !== "customer" ? customer.accountRole : null;
  const setStatus = (status: AdminCustomer["status"]) =>
    act(() => adminSales.setCustomerStatus(customer.id, status), status === "blocked" ? "Customer blocked" : "Customer unblocked");

  return (
    <>
      <PageHeader title={customer.name} description={`Customer since ${formatDate(customer.joinedAt)}`}>
        <StatusBadge status={customer.status} className="self-center px-3 py-1 text-sm" />
        {isAdmin && customer.accountRole === "customer" && !blocked && (
          <Button variant="outline" className="h-10" onClick={() => setInviting(true)}>
            <UserPlus /> Add to team
          </Button>
        )}
        {team ? (
          <span className="self-center text-sm text-muted-foreground">Team member · {roleLabel(team)}</span>
        ) : blocked ? (
          <Button variant="outline" className="h-10" onClick={() => setStatus("active")}>
            <ShieldCheck /> Unblock
          </Button>
        ) : (
          <Confirm
            trigger={
              <Button variant="destructive" className="h-10">
                <Ban /> Block
              </Button>
            }
            title={`Block ${customer.name}?`}
            description="They will not be able to sign in or place new orders."
            confirmLabel="Block customer"
            onConfirm={() => setStatus("blocked")}
          />
        )}
      </PageHeader>
      {inviting && <InviteDialog customer={{ email: customer.accountEmail!, name: customer.name }} onClose={() => setInviting(false)} />}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total spent" value={money(customer.totalSpent)} icon={ShieldCheck} />
        <StatCard label="Orders" value={String(customer.ordersCount)} icon={PackageSearch} />
        <StatCard label="Average order" value={money(customer.ordersCount ? customer.totalSpent / customer.ordersCount : 0)} icon={Eye} />
        <StatCard label="Last order" value={customer.lastOrderAt ? formatDate(customer.lastOrderAt) : "Never"} icon={Mail} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[20rem_1fr]">
        <Panel title="Contact information" className="self-start">
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2">
              <Phone className="size-4 shrink-0 text-brand-ink" /> {customer.phone}
            </li>
            <li className="flex gap-2 break-all">
              <Mail className="size-4 shrink-0 text-brand-ink" /> {customer.email || "No email"}
            </li>
            <li className="flex gap-2">
              <MapPin className="size-4 shrink-0 text-brand-ink" /> {[customer.address, customer.city].filter(Boolean).join(", ")}
            </li>
          </ul>
        </Panel>
        <div className="min-w-0">
          <h2 className="mb-2 font-bold">Order history</h2>
          <DataTable rows={orders} columns={orderColumns.filter((c) => c.key !== "customer")} rowKey={(o) => o.id} emptyTitle="No orders yet" pageSize={8} />
        </div>
      </div>
    </>
  );
}
