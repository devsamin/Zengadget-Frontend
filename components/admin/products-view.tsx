"use client";

import { ExternalLink, Pencil, Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Confirm } from "@/components/shared/confirm-button";
import { ProductImage } from "@/components/shared/product-image";
import { StatusBadge } from "@/components/shared/status-badge";
import { ActionButton, Button } from "@/components/ui/button";
import { LOW_STOCK_THRESHOLD } from "@/constants";
import { useAdminAction, useAdminBrands, useAdminCategories, useAdminProducts } from "@/hooks/queries/use-admin";
import { categoryFamily } from "@/lib/catalog";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { adminCatalog, type AdminProduct } from "@/services/api/admin";
import type { CategoryWithCount, BrandWithCount } from "@/lib/api/catalog-types";
import { type Column, DataTable } from "./data-table";
import { combine, Load } from "./load";
import { PageHeader, SelectBox } from "./ui-kit";

export function ProductsView() {
  const query = combine(useAdminProducts(), useAdminCategories(), useAdminBrands());
  return <Load query={query}>{([products, categories, brands]) => <Products products={products} categories={categories} brands={brands} />}</Load>;
}

function Products({ products, categories, brands }: { products: AdminProduct[]; categories: CategoryWithCount[]; brands: BrandWithCount[] }) {
  const act = useAdminAction();
  const [category, setCategory] = useState("all");
  const [brand, setBrand] = useState("all");
  const [status, setStatus] = useState("all");

  const family = category === "all" ? null : new Set(categoryFamily(categories, category));
  const rows = products.filter(
    (p) => (!family || family.has(p.categoryId)) && (brand === "all" || p.brandId === brand) && (status === "all" || p.status === status),
  );

  const columns: Column<AdminProduct>[] = [
    {
      key: "name",
      header: "Product",
      sort: (p) => p.name,
      cell: (p) => (
        <div className="flex min-w-60 items-center gap-3">
          <span className="relative size-11 shrink-0 overflow-hidden rounded-lg border">
            <ProductImage src={p.images[0]} alt="" sizes="44px" />
          </span>
          <span className="min-w-0">
            <Link href={`/admin/products/${p.id}`} className="block max-w-72 truncate font-semibold hover:text-brand-ink">
              {p.name}
            </Link>
            <span className="text-xs text-muted-foreground">
              {p.sku} · {p.brandName}
            </span>
          </span>
        </div>
      ),
    },
    { key: "category", header: "Category", sort: (p) => p.categoryName, cell: (p) => <span className="whitespace-nowrap">{p.categoryName}</span> },
    {
      key: "price",
      header: "Price",
      align: "right",
      sort: (p) => p.price,
      cell: (p) => (
        <>
          <span className="font-bold">{money(p.price)}</span>
          {p.compareAt && <del className="block text-xs text-muted-foreground">{money(p.compareAt)}</del>}
        </>
      ),
    },
    {
      key: "stock",
      header: "Stock",
      align: "right",
      sort: (p) => p.stock,
      cell: (p) => <span className={cn("font-semibold", !p.stock ? "text-destructive" : p.stock <= LOW_STOCK_THRESHOLD && "text-amber-700")}>{p.stock}</span>,
    },
    { key: "status", header: "Status", sort: (p) => p.status, cell: (p) => <StatusBadge status={p.status} /> },
    {
      key: "featured",
      header: "Featured",
      cell: (p) => (
        <ActionButton
          type="button"
          onClick={() => act(() => adminCatalog.saveProduct({ featured: !p.featured }, p.id), p.featured ? "Removed from featured" : "Marked as featured")}
          className="grid size-8 cursor-pointer place-items-center rounded-lg hover:bg-muted"
          aria-pressed={p.featured}
          aria-label={`Featured: ${p.name}`}
        >
          <Star className={cn("size-4", p.featured ? "fill-amber-400 text-amber-500" : "text-muted-foreground")} />
        </ActionButton>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (p) => (
        <div className="flex justify-end gap-1">
          {p.status === "active" && (
            <Button asChild variant="ghost" size="icon-sm">
              <Link href={`/products/${p.slug}`} aria-label={`View ${p.name} in store`}>
                <ExternalLink />
              </Link>
            </Button>
          )}
          <Button asChild variant="ghost" size="icon-sm">
            <Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`}>
              <Pencil />
            </Link>
          </Button>
          <Confirm
            trigger={
              <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete ${p.name}`}>
                <Trash2 />
              </Button>
            }
            title="Delete this product?"
            description={`“${p.name}” and its reviews will be removed from the store. Past orders keep their record.`}
            onConfirm={() => act(() => adminCatalog.removeProduct(p.id), "Product deleted")}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Products" description={`${products.length} products in your catalogue.`}>
        <Button asChild className="h-10">
          <Link href="/admin/products/new">
            <Plus /> Add product
          </Link>
        </Button>
      </PageHeader>
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(p) => p.id}
        searchText={(p) => `${p.name} ${p.sku} ${p.brandName} ${p.categoryName}`}
        searchPlaceholder="Search by name, SKU or brand"
        emptyTitle="No products match these filters"
        toolbar={
          <>
            <SelectBox
              aria-label="Filter by category"
              value={category}
              onChange={setCategory}
              className="w-48"
              options={[{ value: "all", label: "All categories" }, ...categories.filter((c) => !c.parentId).map((c) => ({ value: c.id, label: c.name }))]}
            />
            <SelectBox aria-label="Filter by brand" value={brand} onChange={setBrand} className="w-36" options={[{ value: "all", label: "All brands" }, ...brands.map((b) => ({ value: b.id, label: b.name }))]} />
            <SelectBox
              aria-label="Filter by status"
              value={status}
              onChange={setStatus}
              className="w-36"
              options={[
                { value: "all", label: "All statuses" },
                { value: "active", label: "Active" },
                { value: "draft", label: "Draft" },
                { value: "archived", label: "Archived" },
              ]}
            />
          </>
        }
      />
    </>
  );
}
