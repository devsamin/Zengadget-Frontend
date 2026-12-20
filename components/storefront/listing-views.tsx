"use client";

import { LayoutGrid, Tags } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ProductBrowser } from "@/components/products/product-browser";
import { CategoryIcon } from "@/components/shared/category-icon";
import { Crumbs } from "@/components/shared/crumbs";
import { ProductImage } from "@/components/shared/product-image";
import { EmptyState, PageSkeleton } from "@/components/shared/states";
import { SORT_OPTIONS } from "@/constants";
import { useDb, useHydrated, useStoreProducts } from "@/hooks/use-store";
import { categoryFamily } from "@/lib/catalog";
import type { SortKey } from "@/types";

export function PageHeading({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mt-3 mb-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
      {description && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>}
    </header>
  );
}

export function AllProductsView() {
  const params = useSearchParams();
  const sale = params.get("sale") === "1";
  const sort = SORT_OPTIONS.find((o) => o.value === params.get("sort"))?.value as SortKey | undefined;
  const title = sale ? "Offers & deals" : "All products";

  return (
    <div className="container-page py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: title }]} />
      <PageHeading title={title} description={sale ? "Everything currently priced below its regular price." : "The full ZenGadget catalogue."} />
      <ProductBrowser key={params.toString()} initial={{ onSaleOnly: sale, sort: sort ?? "popular" }} />
    </div>
  );
}

export function SearchView() {
  const term = useSearchParams().get("q")?.trim() ?? "";
  return (
    <div className="container-page py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Search" }]} />
      <PageHeading title={term ? `Results for “${term}”` : "Search the store"} />
      <ProductBrowser key={term} initial={{ search: term }} />
    </div>
  );
}

export function CategoryView({ slug }: { slug: string }) {
  const { categories } = useDb();
  const hydrated = useHydrated();
  const category = categories.find((c) => c.slug === slug && c.visible);

  if (!category) {
    if (!hydrated) return <PageSkeleton />;
    return (
      <div className="container-page py-10">
        <EmptyState icon={LayoutGrid} title="Category not found" description="It may have been renamed or hidden." action={{ label: "Browse categories", href: "/categories" }} />
      </div>
    );
  }

  const parent = categories.find((c) => c.id === category.parentId);
  const siblings = categories.filter((c) => c.visible && c.parentId === (parent?.id ?? category.id));

  return (
    <div className="container-page py-6">
      <Crumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Categories", href: "/categories" },
          ...(parent ? [{ label: parent.name, href: `/categories/${parent.slug}` }] : []),
          { label: category.name },
        ]}
      />
      <PageHeading title={category.name} description={category.description} />
      {siblings.length > 0 && (
        <nav className="no-scrollbar -mt-2 mb-6 flex gap-2 overflow-x-auto" aria-label="Sub-categories">
          {parent && (
            <Link href={`/categories/${parent.slug}`} className="shrink-0 rounded-full border px-4 py-2 text-sm font-semibold hover:border-ink">
              All {parent.name}
            </Link>
          )}
          {siblings.map((c) => (
            <Link
              key={c.id}
              href={`/categories/${c.slug}`}
              aria-current={c.id === category.id ? "page" : undefined}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${c.id === category.id ? "border-ink bg-ink text-white" : "hover:border-ink"}`}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}
      <ProductBrowser key={category.id} scopeCategoryId={category.id} />
    </div>
  );
}

export function CategoriesView() {
  const { categories } = useDb();
  const products = useStoreProducts();
  const roots = categories.filter((c) => c.visible && !c.parentId);
  return (
    <div className="container-page py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Categories" }]} />
      <PageHeading title="Shop by category" description="Find the right gadget faster." />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {roots.map((root, index) => {
          const family = new Set(categoryFamily(categories, root.id));
          return (
            <li key={root.id} className="overflow-hidden rounded-2xl border bg-card">
              <Link href={`/categories/${root.slug}`} className="group relative block h-44 overflow-hidden bg-muted">
                <ProductImage src={root.image} alt={root.name} sizes="(max-width: 640px) 100vw, 420px" priority={index === 0} className="transition duration-500 group-hover:scale-105" />
              </Link>
              <div className="p-5">
                <Link href={`/categories/${root.slug}`} className="flex items-center gap-2 font-bold hover:text-brand-ink">
                  <CategoryIcon name={root.icon} className="size-5 text-brand-ink" />
                  {root.name}
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">{products.filter((p) => family.has(p.categoryId)).length} products</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {categories
                    .filter((c) => c.parentId === root.id && c.visible)
                    .map((c) => (
                      <li key={c.id}>
                        <Link href={`/categories/${c.slug}`} className="rounded-full bg-muted px-3 py-1 text-xs font-medium hover:bg-brand-soft">
                          {c.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BrandsView() {
  const { brands } = useDb();
  const products = useStoreProducts();
  return (
    <div className="container-page py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Brands" }]} />
      <PageHeading title="Brands" description="Names we stock and stand behind." />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {brands
          .filter((b) => b.active)
          .map((b) => (
            <li key={b.id}>
              <Link href={`/brands/${b.slug}`} className="flex h-full flex-col rounded-2xl border bg-card p-5 transition hover:border-brand hover:shadow-lift">
                <span className="relative flex h-10 items-center text-2xl font-extrabold tracking-tight">
                  {b.logo ? <ProductImage src={b.logo} alt={b.name} sizes="160px" className="object-contain object-left" /> : b.name}
                </span>
                <span className="mt-2 text-xs text-muted-foreground">{b.description}</span>
                <span className="mt-auto pt-3 text-xs font-bold text-brand-ink">{products.filter((p) => p.brandId === b.id).length} products</span>
              </Link>
            </li>
          ))}
      </ul>
    </div>
  );
}

export function BrandView({ slug }: { slug: string }) {
  const { brands } = useDb();
  const hydrated = useHydrated();
  const brand = brands.find((b) => b.slug === slug && b.active);

  if (!brand) {
    if (!hydrated) return <PageSkeleton />;
    return (
      <div className="container-page py-10">
        <EmptyState icon={Tags} title="Brand not found" action={{ label: "See all brands", href: "/brands" }} />
      </div>
    );
  }
  return (
    <div className="container-page py-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Brands", href: "/brands" }, { label: brand.name }]} />
      <PageHeading title={brand.name} description={brand.description} />
      <ProductBrowser key={brand.id} scopeBrandId={brand.id} />
    </div>
  );
}
