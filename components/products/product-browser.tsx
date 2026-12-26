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
import { useBrands, useCategories, useProducts } from "@/hooks/queries/use-catalog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { money } from "@/lib/format";
import type { ProductQuery, SortKey } from "@/types";
import { FilterPanel } from "./filter-panel";
import { ProductGrid } from "./product-grid";

const emptyQuery: ProductQuery = {
  search: "",
  categoryIds: [],
  brandIds: [],
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  onSaleOnly: false,
  sort: "popular",
};

export function ProductBrowser({
  scopeCategoryId,
  scopeBrandId,
  initial,
}: {
  scopeCategoryId?: string;
  scopeBrandId?: string;
  initial?: Partial<ProductQuery>;
}) {
  const [query, setQuery] = useState<ProductQuery>({ ...emptyQuery, ...initial });
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);

  const debouncedSearch = useDebouncedValue(query.search, 350);

  const { data: categories = [] } = useCategories();
  const { data: brands = [] } = useBrands();

  // Category / brand filters: the scoped id (category or brand page) plus any chosen in the panel.
  const categoryParam = [scopeCategoryId, ...query.categoryIds].filter(Boolean).join(",");
  const brandParam = [scopeBrandId, ...query.brandIds].filter(Boolean).join(",");

  const { data, isPending, isPlaceholderData, isError } = useProducts({
    search: debouncedSearch.trim(),
    category: categoryParam || undefined,
    brand: brandParam || undefined,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    inStock: query.inStockOnly,
    onSale: query.onSaleOnly,
    sort: query.sort,
    page,
    pageSize: PAGE_SIZE,
  });

  const products = data?.products ?? [];
  const total = data?.count ?? 0;
  const pages = data?.totalPages ?? 1;

  const change = (changes: Partial<ProductQuery>) => {
    setQuery((q) => ({ ...q, ...changes }));
    setPage(1);
  };
  const clear = () => change({ ...emptyQuery, sort: query.sort });

  // Filter options: within a category page, show that category's subtree; within a brand page, hide brands.
  const panelCategories = useMemo(() => {
    if (!scopeCategoryId) return categories;
    const inScope = new Set<string>();
    const collect = (id: string) => {
      inScope.add(id);
      for (const c of categories) if (c.parentId === id) collect(c.id);
    };
    collect(scopeCategoryId);
    return categories
      .filter((c) => inScope.has(c.id) && c.id !== scopeCategoryId)
      .map((c) => (c.parentId === scopeCategoryId ? { ...c, parentId: null } : c));
  }, [categories, scopeCategoryId]);

  const chips: { label: string; remove: () => void }[] = [
    ...query.categoryIds.map((id) => ({
      label: categories.find((c) => c.id === id)?.name ?? "Category",
      remove: () => change({ categoryIds: query.categoryIds.filter((x) => x !== id) }),
    })),
    ...query.brandIds.map((id) => ({
      label: brands.find((b) => b.id === id)?.name ?? "Brand",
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
      categories={panelCategories}
      brands={scopeBrandId ? [] : brands}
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
            {isPending ? "Loading products…" : `${total} ${total === 1 ? "product" : "products"}`}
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

        {products.length ? (
          <div className={isPlaceholderData ? "opacity-60 transition-opacity" : undefined}>
            <ProductGrid eager products={products} className="md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4" />
          </div>
        ) : isPending ? (
          <GridSkeleton />
        ) : isError ? (
          <EmptyState
            icon={PackageSearch}
            title="Couldn't load products"
            description="Please check your connection and try again."
            action={{ label: "Retry", onClick: () => change({}) }}
          />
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
            page={page}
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
              Show {total}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
