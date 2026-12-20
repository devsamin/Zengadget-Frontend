"use client";

import { Download, PackageCheck, ReceiptText, ShoppingCart, TrendingUp, Wallet } from "lucide-react";
import { useState } from "react";
import { ProductImage } from "@/components/shared/product-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDb } from "@/hooks/use-store";
import { categoryRevenue, customerStats, type DateRange, isRevenueOrder, lastDays, ordersIn, productPerformance, series, statusBreakdown, summarise, trend } from "@/lib/analytics";
import { downloadCsv } from "@/lib/csv";
import { count, formatDate, money, moneyCompact } from "@/lib/format";
import { AreaChart, BarList, ChartCard, ColumnChart } from "./charts";
import { type Column, DataTable } from "./data-table";
import { PageHeader, Panel, SelectBox, StatCard } from "./ui-kit";

type Row = ReturnType<typeof productPerformance>[number];

const inputDate = (ms: number) => {
  const d = new Date(ms);
  return new Date(ms - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

export function ReportsAdmin() {
  const db = useDb();
  const [preset, setPreset] = useState("30");
  const [custom, setCustom] = useState(() => ({ from: inputDate(lastDays(30).from), to: inputDate(Date.now()) }));

  let range: DateRange = lastDays(Number(preset) || 30);
  let invalid = false;
  if (preset === "custom") {
    const from = new Date(`${custom.from}T00:00:00`).getTime();
    const to = new Date(`${custom.to}T23:59:59`).getTime();
    invalid = !(from <= to);
    if (!invalid) range = { from, to };
  }
  const length = range.to - range.from;
  const orders = ordersIn(db.orders, range);
  const previous = ordersIn(db.orders, { from: range.from - length - 1, to: range.from - 1 });
  const now = summarise(orders);
  const before = summarise(previous);
  const points = series(db.orders, range);
  const revenue = points.map((p) => ({ label: p.label, value: p.revenue }));
  const volume = points.map((p) => ({ label: p.label, value: p.orders }));
  const performance = productPerformance(orders);
  const categories = categoryRevenue(db, orders);
  const statuses = statusBreakdown(orders);

  const stats = customerStats(orders);
  const top = [...stats]
    .map(([id, s]) => ({ label: db.customers.find((c) => c.id === id)?.name ?? "Guest", value: s.spent }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
  const cities = new Map<string, number>();
  for (const o of orders) cities.set(o.shipping.city, (cities.get(o.shipping.city) ?? 0) + 1);
  const newCustomers = db.customers.filter((c) => {
    const t = new Date(c.joinedAt).getTime();
    return t >= range.from && t <= range.to;
  }).length;
  const repeat = [...stats.values()].filter((s) => s.orders > 1).length;

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Product",
      sort: (r) => r.name,
      cell: (r) => (
        <div className="flex min-w-56 items-center gap-3">
          <span className="relative size-10 shrink-0 overflow-hidden rounded-lg border">
            <ProductImage src={r.image} alt="" sizes="40px" />
          </span>
          <span className="max-w-80 truncate font-semibold">{r.name}</span>
        </div>
      ),
    },
    { key: "units", header: "Units", align: "right", sort: (r) => r.units, cell: (r) => r.units },
    { key: "revenue", header: "Sales", align: "right", sort: (r) => r.revenue, cell: (r) => money(r.revenue) },
    { key: "profit", header: "Gross profit", align: "right", sort: (r) => r.profit, cell: (r) => money(r.profit) },
    { key: "margin", header: "Margin", align: "right", sort: (r) => r.profit / r.revenue, cell: (r) => `${Math.round((r.profit / r.revenue) * 100)}%` },
  ];

  const exportCsv = () =>
    downloadCsv(`sales-${inputDate(range.from)}-to-${inputDate(range.to)}.csv`, [
      ["Order", "Date", "Customer", "City", "Status", "Subtotal", "Discount", "Delivery", "Total"],
      ...orders.map((o) => [o.id, formatDate(o.createdAt), o.shipping.name, o.shipping.city, o.status, o.subtotal, o.discount, o.delivery, o.total]),
    ]);

  return (
    <>
      <PageHeader title="Reports & analytics" description={`${formatDate(new Date(range.from).toISOString())} – ${formatDate(new Date(range.to).toISOString())}`}>
        <SelectBox
          aria-label="Date range"
          value={preset}
          onChange={setPreset}
          className="w-40"
          options={[
            { value: "7", label: "Last 7 days" },
            { value: "30", label: "Last 30 days" },
            { value: "90", label: "Last 90 days" },
            { value: "365", label: "Last 12 months" },
            { value: "custom", label: "Custom range" },
          ]}
        />
        {preset === "custom" && (
          <>
            <Input type="date" aria-label="From date" className="w-40" value={custom.from} max={custom.to} onChange={(e) => setCustom({ ...custom, from: e.target.value })} />
            <Input type="date" aria-label="To date" className="w-40" value={custom.to} min={custom.from} onChange={(e) => setCustom({ ...custom, to: e.target.value })} />
          </>
        )}
        <Button variant="outline" className="h-10" onClick={exportCsv} disabled={!orders.length}>
          <Download /> Export CSV
        </Button>
      </PageHeader>
      {invalid && <p className="mb-3 text-sm font-medium text-destructive">The start date must be on or before the end date. Showing the last 30 days.</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Revenue" value={money(now.revenue)} icon={Wallet} change={trend(now.revenue, before.revenue)} hint="vs previous period" />
        <StatCard label="Orders" value={count(now.orders)} icon={ShoppingCart} change={trend(now.orders, before.orders)} hint="vs previous period" />
        <StatCard label="Average order value" value={money(now.average)} icon={ReceiptText} change={trend(now.average, before.average)} hint="vs previous period" />
        <StatCard label="Gross profit" value={money(now.profit)} icon={TrendingUp} change={trend(now.profit, before.profit)} hint="on goods sold" />
      </div>

      <Tabs defaultValue="sales" className="mt-4">
        <TabsList className="no-scrollbar mb-2 max-w-full justify-start overflow-x-auto">
          {[
            ["sales", "Sales & revenue"],
            ["orders", "Orders"],
            ["products", "Products"],
            ["customers", "Customers"],
          ].map(([v, l]) => (
            <TabsTrigger key={v} value={v} className="px-3">
              {l}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="sales" className="grid gap-4 xl:grid-cols-3">
          <ChartCard title="Revenue report" description="Excludes cancelled and returned orders" data={revenue} format={money} valueLabel="Revenue" className="xl:col-span-2">
            <AreaChart data={revenue} format={money} axisFormat={moneyCompact} label="Revenue over time" />
          </ChartCard>
          <ChartCard title="Sales by category" data={categories} format={money} valueLabel="Sales">
            <BarList data={categories.slice(0, 8)} format={money} />
          </ChartCard>
        </TabsContent>
        <TabsContent value="orders" className="grid gap-4 xl:grid-cols-3">
          <ChartCard title="Order volume" description={`${count(now.units)} units across ${orders.length} orders`} data={volume} format={count} valueLabel="Orders" className="xl:col-span-2">
            <ColumnChart data={volume} format={count} label="Orders over time" />
          </ChartCard>
          <ChartCard title="Orders by status" data={statuses} format={count} valueLabel="Orders">
            <BarList data={statuses} format={count} />
          </ChartCard>
        </TabsContent>
        <TabsContent value="products" className="space-y-4">
          <ChartCard title="Best-selling products" description="Units sold" data={performance.slice(0, 8).map((p) => ({ label: p.name, value: p.units }))} format={count} valueLabel="Units">
            <BarList data={performance.slice(0, 8).map((p) => ({ label: p.name, value: p.units }))} format={count} />
          </ChartCard>
          <h2 className="font-bold">Product performance</h2>
          <DataTable key={preset} rows={performance} columns={columns} rowKey={(r) => r.id} searchText={(r) => r.name} searchPlaceholder="Search products" emptyTitle="No sales in this period" />
        </TabsContent>
        <TabsContent value="customers" className="grid gap-4 xl:grid-cols-3">
          <Panel title="Customer analytics">
            <dl className="space-y-3">
              {[
                ["Customers who ordered", stats.size],
                ["Ordered more than once", repeat],
                ["New accounts", newCustomers],
                ["Cancelled or returned orders", orders.filter((o) => !isRevenueOrder(o)).length],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 rounded-xl border p-3">
                  <dt className="flex items-center gap-2 text-sm">
                    <PackageCheck className="size-4 text-brand-ink" /> {label}
                  </dt>
                  <dd className="text-lg font-extrabold">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <ChartCard title="Top customers" description="By spend" data={top} format={money} valueLabel="Spent">
            <BarList data={top} format={money} />
          </ChartCard>
          <ChartCard title="Orders by city" data={[...cities].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)} format={count} valueLabel="Orders">
            <BarList data={[...cities].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 8)} format={count} />
          </ChartCard>
        </TabsContent>
      </Tabs>
    </>
  );
}
