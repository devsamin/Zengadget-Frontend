"use client";

import { AlertTriangle, Boxes, PackageX, SlidersHorizontal, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Field } from "@/components/shared/field";
import { ProductImage } from "@/components/shared/product-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LOW_STOCK_THRESHOLD } from "@/constants";
import { useAdminAction, useInventory, useInventoryLogs } from "@/hooks/queries/use-admin";
import { count, formatDateTime, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { adminInventory, type InventoryItem, type StockLog } from "@/services/api/admin";
import { type Column, DataTable } from "./data-table";
import { combine, Load } from "./load";
import { FormDialog } from "./taxonomy-views";
import { NumberInput, PageHeader, SelectBox, StatCard } from "./ui-kit";

function AdjustDialog({ product, onClose }: { product: InventoryItem; onClose: () => void }) {
  const act = useAdminAction();
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? "");
  const [mode, setMode] = useState("add");
  const [amount, setAmount] = useState<number | null>(null);
  const [reason, setReason] = useState("Supplier restock");
  const current = product.variants.find((v) => v.id === variantId)?.stock ?? product.stock;
  const next = amount === null ? current : mode === "set" ? amount : mode === "add" ? current + amount : current - amount;

  return (
    <FormDialog
      title="Adjust stock"
      description={product.name}
      onClose={onClose}
      submitLabel="Update stock"
      onSubmit={async () => {
        const ok = await act(async () => {
          if (amount === null) throw new Error("Enter a quantity.");
          if (next < 0) throw new Error("Stock cannot go below zero.");
          await adminInventory.adjust(product.id, variantId || null, next, reason.trim() || "Manual adjustment");
        }, "Stock updated");
        if (ok) onClose();
      }}
    >
      {product.variants.length > 0 && (
        <Field label={product.variantLabel || "Variant"}>
          {(p) => <SelectBox {...p} value={variantId} onChange={setVariantId} options={product.variants.map((v) => ({ value: v.id, label: `${v.name} (${v.stock} on hand)` }))} />}
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Action">
          {(p) => (
            <SelectBox
              {...p}
              value={mode}
              onChange={setMode}
              options={[
                { value: "add", label: "Add stock" },
                { value: "remove", label: "Remove stock" },
                { value: "set", label: "Set exact count" },
              ]}
            />
          )}
        </Field>
        <Field label="Quantity">{(p) => <NumberInput {...p} required value={amount} onChange={setAmount} />}</Field>
      </div>
      <Field label="Reason">{(p) => <Input {...p} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
      <p className={cn("rounded-xl p-3 text-sm font-semibold", next < 0 ? "bg-red-50 text-red-800" : "bg-muted")}>
        {current} on hand → {next} after this change
      </p>
    </FormDialog>
  );
}

export function InventoryAdmin() {
  const query = combine(useInventory(), useInventoryLogs());
  return <Load query={query}>{([products, logs]) => <Inventory products={products} inventoryLog={logs} />}</Load>;
}

function Inventory({ products, inventoryLog }: { products: InventoryItem[]; inventoryLog: StockLog[] }) {
  const [tab, setTab] = useState("all");
  const [adjusting, setAdjusting] = useState<InventoryItem | null>(null);
  const low = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD);
  const out = products.filter((p) => p.stock === 0);
  const rows = (tab === "low" ? low : tab === "out" ? out : products).slice().sort((a, b) => a.stock - b.stock);

  const productColumn = (p: InventoryItem | undefined, sub: string, name?: string) => (
    <div className="flex min-w-56 items-center gap-3">
      <span className="relative size-10 shrink-0 overflow-hidden rounded-lg border">
        <ProductImage src={p?.image ?? ""} alt="" sizes="40px" />
      </span>
      <span>
        {p ? (
          <Link href={`/admin/products/${p.id}`} className="block max-w-72 truncate font-semibold hover:text-brand-ink">
            {p.name}
          </Link>
        ) : (
          <span className="font-semibold text-muted-foreground">{name || "Deleted product"}</span>
        )}
        <span className="block text-xs text-muted-foreground">{sub}</span>
      </span>
    </div>
  );

  const columns: Column<InventoryItem>[] = [
    { key: "name", header: "Product", sort: (p) => p.name, cell: (p) => productColumn(p, p.variants.map((v) => `${v.name}: ${v.stock}`).join(" · ")) },
    { key: "sku", header: "SKU", sort: (p) => p.sku, cell: (p) => <code className="text-xs whitespace-nowrap">{p.sku}</code> },
    { key: "stock", header: "On hand", align: "right", sort: (p) => p.stock, cell: (p) => <span className="font-bold">{p.stock}</span> },
    { key: "value", header: "Stock value (cost)", align: "right", sort: (p) => p.stock * p.costPrice, cell: (p) => money(p.stock * p.costPrice) },
    {
      key: "level",
      header: "Level",
      cell: (p) => (
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", !p.stock ? "bg-red-100 text-red-800" : p.stock <= LOW_STOCK_THRESHOLD ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800")}>
          {!p.stock ? "Out of stock" : p.stock <= LOW_STOCK_THRESHOLD ? "Low stock" : "Healthy"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (p) => (
        <Button variant="outline" size="sm" onClick={() => setAdjusting(p)}>
          <SlidersHorizontal /> Adjust
        </Button>
      ),
    },
  ];

  const logColumns: Column<StockLog>[] = [
    { key: "date", header: "When", sort: (l) => l.createdAt, cell: (l) => <span className="whitespace-nowrap">{formatDateTime(l.createdAt)}</span> },
    {
      key: "product",
      header: "Product",
      cell: (l) => {
        const p = products.find((x) => x.id === l.productId);
        return productColumn(p, l.variantName || p?.sku || "", l.productName);
      },
    },
    { key: "change", header: "Change", align: "right", sort: (l) => l.change, cell: (l) => <span className={cn("font-bold", l.change > 0 ? "text-emerald-700" : "text-red-700")}>{l.change > 0 ? `+${l.change}` : l.change}</span> },
    { key: "after", header: "Stock after", align: "right", cell: (l) => l.stockAfter },
    { key: "reason", header: "Reason", cell: (l) => (l.actorName ? `${l.reason} · ${l.actorName}` : l.reason) },
  ];

  return (
    <>
      <PageHeader title="Inventory" description={`Items at ${LOW_STOCK_THRESHOLD} units or fewer are flagged as low.`} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Units on hand" value={count(products.reduce((s, p) => s + p.stock, 0))} icon={Boxes} />
        <StatCard label="Stock value at cost" value={money(products.reduce((s, p) => s + p.stock * p.costPrice, 0))} icon={Wallet} />
        <StatCard label="Low stock" value={String(low.length)} icon={AlertTriangle} />
        <StatCard label="Out of stock" value={String(out.length)} icon={PackageX} />
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="no-scrollbar max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="all" className="px-3">
            All stock
          </TabsTrigger>
          <TabsTrigger value="low" className="px-3">
            Low ({low.length})
          </TabsTrigger>
          <TabsTrigger value="out" className="px-3">
            Out ({out.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="px-3">
            History
          </TabsTrigger>
        </TabsList>
        {["all", "low", "out"].map((value) => (
          <TabsContent key={value} value={value}>
            <DataTable rows={rows} columns={columns} rowKey={(p) => p.id} searchText={(p) => `${p.name} ${p.sku}`} searchPlaceholder="Search name or SKU" emptyTitle="Nothing in this list" />
          </TabsContent>
        ))}
        <TabsContent value="history">
          <DataTable rows={inventoryLog} columns={logColumns} rowKey={(l) => l.id} emptyTitle="No stock changes yet" />
        </TabsContent>
      </Tabs>
      {adjusting && <AdjustDialog product={adjusting} onClose={() => setAdjusting(null)} />}
    </>
  );
}
