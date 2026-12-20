"use client";

import { PackageSearch, Search, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState, GridSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PAGE_SIZE, SORT_OPTIONS } from "@/constants";
import { useDb, useHydrated, useStoreProducts } from "@/hooks/use-store";
import { categoryFamily, emptyQuery, queryProducts } from "@/lib/catalog";
import { money } from "@/lib/format";
import type { ProductQuery, SortKey } from "@/types";
import { FilterPanel } from "./filter-panel";
import { ProductGrid } from "./product-grid";

export function ProductBrowser({
  scopeCategoryId,
  scopeBrandId,
  initial,
}: {
  scopeCategoryId?: string;
  scopeBrandId?: string;
  initial?: Partial<ProductQuery>;
}) {
  const db = useDb();
  const hydrated = useHydrated();
  const all = useStoreProducts();
  const [query, setQuery] = useState<ProductQuery>({ ...emptyQuery, ...initial });
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);

  const scoped = useMemo(() => {
    const family = scopeCategoryId ? new Set(categoryFamily(db.categories, scopeCategoryId)) : null;
    return all.filter((p) => (!family || family.has(p.categoryId)) && (!scopeBrandId || p.brandId === scopeBrandId));
  }, [all, db.categories, scopeCategoryId, scopeBrandId]);

  const results = useMemo(() => queryProducts(scoped, query, db.categories), [scoped, query, db.categories]);
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = results.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const change = (changes: Partial<ProductQuery>) => {
    setQuery((q) => ({ ...q, ...changes }));
    setPage(1);
  };
  const clear = () => change({ ...emptyQuery, sort: query.sort });

  const chips: { label: string; remove: () => void }[] = [
    ...query.categoryIds.map((id) => ({
      label: db.categories.find((c) => c.id === id)?.name ?? "Category",
      remove: () => change({ categoryIds: query.categoryIds.filter((x) => x !== id) }),
    })),
    ...query.brandIds.map((id) => ({
      label: db.brands.find((b) => b.id === id)?.name ?? "Brand",
      remove: () => change({ brandIds: query.brandIds.filter((x) => x !== id) }),
    })),
    ...(query.minPrice !== null || query.maxPrice !== null
      ? [
          {
            label: `${money(query.minPrice ?? 0)} – ${query.maxPrice === null ? "any" : money(query.maxPrice)}`,
            remove: () => change({ minPrice: null, maxPrice: null }),
          },
        ]
      : []),
    ...(query.inStockOnly ? [{ label: "In stock", remove: () => change({ inStockOnly: false }) }] : []),
    ...(query.onSaleOnly ? [{ label: "On sale", remove: () => change({ onSaleOnly: false }) }] : []),
  ];

  const filters = (
    <FilterPanel
      query={query}
      onChange={change}
      categories={scopeCategoryId ? db.categories.filter((c) => categoryFamily(db.categories, scopeCategoryId).includes(c.id) && c.id !== scopeCategoryId).map((c) => (c.parentId === scopeCategoryId ? { ...c, parentId: null } : c)) : db.categories}
      brands={scopeBrandId ? [] : db.brands}
      products={scoped}
    />
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
      <aside className="hidden self-start rounded-2xl border p-5 lg:block" aria-label="Filters">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-extrabold">Filters</h2>
          {chips.length > 0 && (
            <button type="button" onClick={clear} className="cursor-pointer text-xs font-semibold text-brand-ink hover:underline">
              Clear all
            </button>
          )}
        </div>
        {filters}
      </aside>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-56">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query.search}
              onChange={(e) => change({ search: e.target.value })}
              placeholder="Search in these products"
              aria-label="Search in these products"
              className="pl-9"
            />
          </div>
          <Button variant="outline" className="h-10 lg:hidden" onClick={() => setDrawer(true)}>
            <SlidersHorizontal /> Filters{chips.length > 0 && ` (${chips.length})`}
          </Button>
          <Select value={query.sort} onValueChange={(v) => change({ sort: v as SortKey })}>
            <SelectTrigger className="w-44" aria-label="Sort products">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="my-3 flex flex-wrap items-center gap-2">
          <p className="mr-1 text-sm text-muted-foreground" aria-live="polite">
            {results.length} {results.length === 1 ? "product" : "products"}
          </p>
          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.remove}
              className="flex cursor-pointer items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink"
              aria-label={`Remove filter ${chip.label}`}
            >
              {chip.label} <X className="size-3" />
            </button>
          ))}
        </div>

        {visible.length ? (
          <ProductGrid eager products={visible} className="md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4" />
        ) : !hydrated ? (
          <GridSkeleton />
        ) : (
          <EmptyState
            icon={PackageSearch}
            title="Nothing matches those filters"
            description="Try a wider price range or a different keyword."
            action={{ label: "Clear filters", onClick: clear }}
          />
        )}

        <div className="mt-8">
          <Pagination
            page={current}
            pages={pages}
            onChange={(n) => {
              setPage(n);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      </div>

      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" className="w-[88%] gap-0 data-[side=left]:sm:max-w-sm">
          <SheetHeader className="border-b">
            <SheetTitle className="font-extrabold">Filters</SheetTitle>
            <SheetDescription className="sr-only">Narrow down the product list</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4">{filters}</div>
          <SheetFooter className="flex-row border-t">
            <Button variant="outline" size="lg" className="flex-1" onClick={clear}>
              Clear
            </Button>
            <Button size="lg" className="flex-1" onClick={() => setDrawer(false)}>
              Show {results.length}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
