"use client";

import { AlertTriangle, Clock, Package, Plus, ShoppingCart, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProductImage } from "@/components/shared/product-image";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { LOW_STOCK_THRESHOLD } from "@/constants";
import { useDb } from "@/hooks/use-store";
import { lastDays, ordersIn, productPerformance, series, statusBreakdown, summarise, trend } from "@/lib/analytics";
import { count, formatDate, formatDateTime, money, moneyCompact } from "@/lib/format";
import { AreaChart, BarList, ChartCard } from "./charts";
import { PageHeader, Panel, SelectBox, StatCard } from "./ui-kit";

export function DashboardView() {
  const db = useDb();
  const [days, setDays] = useState("30");
  const range = lastDays(Number(days));
  const previous = lastDays(Number(days), range.from - 1);
  const orders = ordersIn(db.orders, range);
  const now = summarise(orders);
  const before = summarise(ordersIn(db.orders, previous));
  const all = summarise(db.orders);

  const revenue = series(db.orders, range).map((p) => ({ label: p.label, value: p.revenue }));
  const statuses = statusBreakdown(orders);
  const lowStock = db.products.filter((p) => p.status === "active" && p.stock <= LOW_STOCK_THRESHOLD).sort((a, b) => a.stock - b.stock);
  const best = productPerformance(orders).slice(0, 5);
  const recent = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const hint = `last ${days} days vs prior ${days}`;

  return (
    <>
      <PageHeader title="Dashboard" description="How your store is doing.">
        <SelectBox
          aria-label="Date range"
          value={days}
          onChange={setDays}
          className="w-40"
          options={[
            { value: "7", label: "Last 7 days" },
            { value: "30", label: "Last 30 days" },
            { value: "90", label: "Last 90 days" },
            { value: "365", label: "Last 12 months" },
          ]}
        />
        <Button asChild className="h-10">
          <Link href="/admin/products/new">
            <Plus /> Add product
          </Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Total revenue" value={money(all.revenue)} icon={Wallet} change={trend(now.revenue, before.revenue)} hint={hint} />
        <StatCard label="Total orders" value={count(db.orders.length)} icon={ShoppingCart} change={trend(now.orders, before.orders)} hint={hint} />
        <StatCard label="Total products" value={count(db.products.length)} icon={Package} hint={`${db.products.filter((p) => p.status === "active").length} active`} />
        <StatCard label="Total customers" value={count(db.customers.length)} icon={Users} hint={`${db.customers.filter((c) => c.status === "active").length} active`} />
        <StatCard label="Pending orders" value={count(db.orders.filter((o) => o.status === "Pending").length)} icon={Clock} hint="Waiting for confirmation" />
        <StatCard label="Low stock products" value={count(lowStock.length)} icon={AlertTriangle} hint={`${lowStock.filter((p) => !p.stock).length} out of stock`} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard title="Revenue" description={`${money(now.revenue)} in this period, excluding cancelled and returned`} data={revenue} format={money} valueLabel="Revenue" className="xl:col-span-2">
          <AreaChart data={revenue} format={money} axisFormat={moneyCompact} label="Revenue over time" />
        </ChartCard>
        <ChartCard title="Order statistics" description={`${orders.length} orders in this period by status`} data={statuses} format={count} valueLabel="Orders">
          <BarList data={statuses} format={count} />
        </ChartCard>

        <Panel title="Recent orders" className="xl:col-span-2" action={<Link href="/admin/orders" className="text-xs font-semibold text-brand-ink hover:underline">View all</Link>}>
          <ul className="divide-y">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 py-2.5 hover:bg-muted/60">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{o.id}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {o.shipping.name} · {formatDate(o.createdAt)}
                    </span>
                  </span>
                  <StatusBadge status={o.status} />
                  <span className="w-20 text-right text-sm font-bold tabular-nums">{money(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Best selling products" description="Units sold in this period">
          <ol className="space-y-3">
            {best.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3">
                <span className="w-4 text-xs font-bold text-muted-foreground">{i + 1}</span>
                <span className="relative size-10 shrink-0 overflow-hidden rounded-lg border">
                  <ProductImage src={p.image} alt="" sizes="40px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{p.name}</span>
                  <span className="text-xs text-muted-foreground">{money(p.revenue)}</span>
                </span>
                <span className="text-sm font-bold tabular-nums">{p.units}</span>
              </li>
            ))}
            {!best.length && <li className="text-sm text-muted-foreground">No sales in this period.</li>}
          </ol>
        </Panel>

        <Panel title="Low stock" className="xl:col-span-2" action={<Link href="/admin/inventory" className="text-xs font-semibold text-brand-ink hover:underline">Manage inventory</Link>}>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {lowStock.slice(0, 6).map((p) => (
              <li key={p.id} className="flex min-w-0 items-center gap-3 rounded-xl border p-2.5">
                <span className="relative size-10 shrink-0 overflow-hidden rounded-lg">
                  <ProductImage src={p.images[0]} alt="" sizes="40px" />
                </span>
                <Link href={`/admin/products/${p.id}`} className="min-w-0 flex-1 truncate text-sm font-semibold hover:text-brand-ink">
                  {p.name}
                </Link>
                <span className={`text-xs font-bold ${p.stock ? "text-amber-700" : "text-destructive"}`}>{p.stock ? `${p.stock} left` : "Out"}</span>
              </li>
            ))}
            {!lowStock.length && <li className="text-sm text-muted-foreground">Everything is well stocked.</li>}
          </ul>
        </Panel>

        <Panel title="Recent activity">
          <ul className="space-y-3">
            {db.activities.slice(0, 6).map((a) => (
              <li key={a.id} className="flex gap-3">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />
                <div>
                  <p className="text-sm">{a.message}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
