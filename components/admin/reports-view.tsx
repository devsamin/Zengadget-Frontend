"use client";

import { Download, PackageCheck, ReceiptText, ShoppingCart, TrendingUp, Wallet } from "lucide-react";
import { useState } from "react";
import { ProductImage } from "@/components/shared/product-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PAYMENT_LABELS } from "@/constants";
import { useAdminCustomers, useAdminOrders, useReport } from "@/hooks/queries/use-admin";
import { saveCsv } from "@/lib/csv";
import { run } from "@/lib/feedback";
import { count, formatDate, money, moneyCompact } from "@/lib/format";
import { type AdminCustomer, type AdminOrderRow, adminInsights, type ExportType, type ProductSales, type Report } from "@/services/api/admin";
import { AreaChart, BarList, ChartCard, ColumnChart } from "./charts";
import { type Column, DataTable } from "./data-table";
import { combine, Load } from "./load";
import { PageHeader, Panel, SelectBox, StatCard } from "./ui-kit";

type Row = ProductSales;

const DAY = 86_400_000;

const inputDate = (ms: number) => {
  const d = new Date(ms);
  return new Date(ms - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

const lastDays = (days: number) => ({ from: inputDate(Date.now() - (days - 1) * DAY), to: inputDate(Date.now()) });

export function ReportsAdmin() {
  const [preset, setPreset] = useState("30");
  const [custom, setCustom] = useState(() => lastDays(30));
  const [kind, setKind] = useState<ExportType>("orders");

  const invalid = preset === "custom" && !(custom.from && custom.to && custom.from <= custom.to);
  const { from, to } = preset === "custom" && !invalid ? custom : lastDays(Number(preset) || 30);
  // The report has the totals; the order list adds the per-city and repeat-buyer figures.
  const query = combine(useReport(from, to), useAdminOrders({ from, to }), useAdminCustomers());

  return (
    <>
      <PageHeader title="Reports & analytics" description={`${formatDate(from)} – ${formatDate(to)}`}>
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
        <SelectBox
          aria-label="Report to export"
          value={kind}
          onChange={(v) => setKind(v as ExportType)}
          className="w-36"
          options={[
            { value: "orders", label: "Orders" },
            { value: "sales", label: "Sales" },
            { value: "products", label: "Products" },
            { value: "customers", label: "Customers" },
          ]}
        />
        <Button variant="outline" className="h-10" onClick={() => run(async () => saveCsv(`${kind}-${from}-to-${to}.csv`, await adminInsights.exportReport(kind, from, to)))}>
          <Download /> Export CSV
        </Button>
      </PageHeader>
      {invalid && <p className="mb-3 text-sm font-medium text-destructive">The start date must be on or before the end date. Showing the last 30 days.</p>}
      <Load query={query}>{([report, orders, customers]) => <ReportBody key={`${from}-${to}`} report={report} orders={orders} customers={customers} from={from} to={to} />}</Load>
    </>
  );
}

function ReportBody({ report, orders, customers, from, to }: { report: Report; orders: AdminOrderRow[]; customers: AdminCustomer[]; from: string; to: string }) {
  const { current: now, trends } = report.summary;
  const revenue = report.series.map((p) => ({ label: p.label, value: p.revenue }));
  const volume = report.series.map((p) => ({ label: p.label, value: p.orders }));
  const performance = report.products;
  const categories = report.categories;
  const statuses = report.statusBreakdown;
  const methods = report.paymentMethods.map((m) => ({ label: PAYMENT_LABELS[m.method], value: m.revenue }));
  const top = report.customers.slice(0, 8).map((c) => ({ label: c.name, value: c.spent }));

  const perCustomer = new Map<string, number>();
  const perCity = new Map<string, number>();
  for (const o of orders) {
    perCustomer.set(o.customerId, (perCustomer.get(o.customerId) ?? 0) + 1);
    perCity.set(o.city, (perCity.get(o.city) ?? 0) + 1);
  }
  const cities = [...perCity].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  const repeat = [...perCustomer.values()].filter((n) => n > 1).length;
  const newCustomers = customers.filter((c) => {
    const day = inputDate(new Date(c.joinedAt).getTime());
    return day >= from && day <= to;
  }).length;
  const released = statuses.filter((s) => s.label === "Cancelled" || s.label === "Returned").reduce((sum, s) => sum + s.value, 0);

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

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Revenue" value={money(now.revenue)} icon={Wallet} change={trends.revenue} hint="vs previous period" />
        <StatCard label="Orders" value={count(now.orders)} icon={ShoppingCart} change={trends.orders} hint="vs previous period" />
        <StatCard label="Average order value" value={money(now.average)} icon={ReceiptText} change={trends.average} hint="vs previous period" />
        <StatCard label="Gross profit" value={money(now.profit)} icon={TrendingUp} change={trends.profit} hint="on goods sold" />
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
          <ChartCard title="Order volume" description={`${count(now.units)} units across ${now.orders} orders`} data={volume} format={count} valueLabel="Orders" className="xl:col-span-2">
            <ColumnChart data={volume} format={count} label="Orders over time" />
          </ChartCard>
          <ChartCard title="Orders by status" data={statuses} format={count} valueLabel="Orders">
            <BarList data={statuses} format={count} />
          </ChartCard>
          <ChartCard title="Sales by payment method" data={methods} format={money} valueLabel="Sales">
            <BarList data={methods} format={money} />
          </ChartCard>
        </TabsContent>
        <TabsContent value="products" className="space-y-4">
          <ChartCard title="Best-selling products" description="Units sold" data={performance.slice(0, 8).map((p) => ({ label: p.name, value: p.units }))} format={count} valueLabel="Units">
            <BarList data={performance.slice(0, 8).map((p) => ({ label: p.name, value: p.units }))} format={count} />
          </ChartCard>
          <h2 className="font-bold">Product performance (top 20 — export Products for all)</h2>
          <DataTable rows={performance} columns={columns} rowKey={(r) => `${r.id}-${r.name}`} searchText={(r) => r.name} searchPlaceholder="Search products" emptyTitle="No sales in this period" />
        </TabsContent>
        <TabsContent value="customers" className="grid gap-4 xl:grid-cols-3">
          <Panel title="Customer analytics">
            <dl className="space-y-3">
              {[
                ["Customers who ordered", perCustomer.size],
                ["Ordered more than once", repeat],
                ["New accounts", newCustomers],
                ["Cancelled or returned orders", released],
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
          <ChartCard title="Orders by city" data={cities} format={count} valueLabel="Orders">
            <BarList data={cities.slice(0, 8)} format={count} />
          </ChartCard>
        </TabsContent>
      </Tabs>
    </>
  );
}
