"use client";

import { BadgeCheck, Flame, Headset, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";
import { ProductGrid, ProductRail } from "@/components/products/product-grid";
import { ProductImage } from "@/components/shared/product-image";
import { Stars } from "@/components/shared/rating";
import { SectionHeading } from "@/components/shared/section-heading";
import { useDb, useStoreProducts } from "@/hooks/use-store";
import { categoryFamily, isFlashLive } from "@/lib/catalog";
import { initials, money } from "@/lib/format";
import type { HomeSection, ProductView } from "@/types";
import { HeroBanner, PromoBanners, WideBanner } from "./banners";
import { Countdown } from "./countdown";
import { Newsletter } from "./newsletter";

function TrustStrip() {
  const { settings } = useDb();
  const items = [
    [ShieldCheck, "100% genuine", "Sourced from authorised channels"],
    [Truck, "Nationwide delivery", `Free over ${money(settings.delivery.freeThreshold)}`],
    [PackageCheck, "7-day replacement", "On faulty or wrong items"],
    [Headset, "Real support", "Call or WhatsApp us"],
  ] as const;
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border lg:grid-cols-4">
      {items.map(([Icon, title, text]) => (
        <li key={title} className="flex items-center gap-3 bg-card p-4">
          <Icon className="size-6 shrink-0 text-brand-ink" />
          <div>
            <p className="text-sm font-bold">{title}</p>
            <p className="text-xs text-muted-foreground">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function CategoryTiles({ title }: { title: string }) {
  const { categories } = useDb();
  const roots = categories.filter((c) => c.visible && !c.parentId);
  return (
    <section>
      <SectionHeading title={title} href="/categories" linkLabel="All categories" />
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0 lg:gap-4">
        {roots.map((c) => (
          <Link key={c.id} href={`/categories/${c.slug}`} className="group w-28 shrink-0 text-center sm:w-auto">
            <span className="relative block aspect-square overflow-hidden rounded-2xl border bg-muted transition group-hover:border-brand group-hover:shadow-lift">
              <ProductImage src={c.image} alt="" sizes="(max-width: 640px) 112px, 240px" className="transition duration-500 group-hover:scale-108" />
            </span>
            <span className="mt-2 block text-xs font-semibold group-hover:text-brand-ink sm:text-sm">{c.name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function FlashSection({ title, products }: { title: string; products: ProductView[] }) {
  const db = useDb();
  if (!isFlashLive(db)) return null;
  const deals = db.flashSale.items.flatMap((i) => products.find((p) => p.id === i.productId) ?? []);
  if (!deals.length) return null;
  return (
    <section className="overflow-hidden rounded-3xl bg-ink p-4 sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            <Flame className="size-7 fill-brand text-brand" /> {db.flashSale.title || title}
          </h2>
          <p className="mt-1 text-sm text-white/60">{db.flashSale.subtitle}</p>
        </div>
        <Countdown endsAt={db.flashSale.endsAt} />
      </div>
      <ProductRail products={deals} />
      <div className="mt-4 text-center">
        <Link href="/products?sale=1" className="inline-flex h-10 items-center rounded-full bg-white px-6 text-sm font-bold text-ink transition hover:bg-brand">
          See every offer
        </Link>
      </div>
    </section>
  );
}

function BrandShowcase({ title }: { title: string }) {
  const { brands } = useDb();
  return (
    <section>
      <SectionHeading title={title} href="/brands" linkLabel="All brands" />
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
        {brands
          .filter((b) => b.active)
          .slice(0, 18)
          .map((b) => (
            <li key={b.id}>
              <Link href={`/brands/${b.slug}`} className="relative grid h-20 place-items-center rounded-2xl border bg-card px-2 text-center text-base font-extrabold tracking-tight text-ink/55 transition hover:border-brand hover:text-ink hover:shadow-card">
                {b.logo ? <ProductImage src={b.logo} alt={b.name} sizes="160px" className="object-contain p-3" /> : b.name}
              </Link>
            </li>
          ))}
      </ul>
    </section>
  );
}

function Testimonials({ title }: { title: string }) {
  const { reviews, products } = useDb();
  const seen = new Set<string>();
  const picks = reviews
    .filter((r) => r.status === "approved" && r.rating >= 4)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .filter((r) => !seen.has(r.title) && seen.add(r.title))
    .slice(0, 4);
  if (!picks.length) return null;
  return (
    <section>
      <SectionHeading title={title} subtitle="Recent reviews from shoppers (demo data)" />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {picks.map((r) => (
          <li key={r.id} className="flex min-w-0 flex-col rounded-2xl border bg-card p-5">
            <Stars value={r.rating} />
            <p className="mt-3 font-bold">{r.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{r.comment}</p>
            <div className="mt-auto flex items-center gap-3 pt-5">
              <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-ink">{initials(r.author)}</span>
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-sm font-semibold">
                  {r.author}
                  {r.verified && <BadgeCheck className="size-4 text-brand-ink" aria-label="Verified buyer" />}
                </p>
                <p className="truncate text-xs text-muted-foreground">{products.find((p) => p.id === r.productId)?.name}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Section({ section, products }: { section: HomeSection; products: ProductView[] }) {
  const { banners, categories } = useDb();
  const placed = (placement: string) => banners.filter((b) => b.active && b.placement === placement).sort((a, b) => a.order - b.order);
  const flagged = (flag: "newArrival" | "bestSeller" | "featured") =>
    products.filter((p) => p[flag]).sort((a, b) => (flag === "newArrival" ? b.createdAt.localeCompare(a.createdAt) : b.sold - a.sold));

  const grid = (list: ProductView[], href: string) =>
    list.length ? (
      <section>
        <SectionHeading title={section.title} href={href} />
        <ProductGrid products={list.slice(0, 10)} className="lg:grid-cols-5" />
      </section>
    ) : null;

  switch (section.type) {
    case "categories":
      return <CategoryTiles title={section.title} />;
    case "flash":
      return <FlashSection title={section.title} products={products} />;
    case "newArrivals":
      return grid(flagged("newArrival"), "/products?sort=newest");
    case "bestSellers":
      return grid(flagged("bestSeller"), "/products?sort=popular");
    case "featured":
      return grid(flagged("featured"), "/products");
    case "category": {
      const category = categories.find((c) => c.id === section.categoryId && c.visible);
      if (!category) return null;
      const family = new Set(categoryFamily(categories, category.id));
      const list = products.filter((p) => family.has(p.categoryId)).sort((a, b) => b.sold - a.sold);
      return list.length ? (
        <section>
          <SectionHeading title={section.title} href={`/categories/${category.slug}`} />
          <ProductRail products={list.slice(0, 10)} />
        </section>
      ) : null;
    }
    case "promo":
      return <PromoBanners banners={placed("promo")} />;
    case "wide":
      return <WideBanner banners={placed("wide")} />;
    case "brands":
      return <BrandShowcase title={section.title} />;
    case "reviews":
      return <Testimonials title={section.title} />;
    case "newsletter":
      return <Newsletter title={section.title} />;
  }
}

export function HomeView() {
  const { banners, content } = useDb();
  const products = useStoreProducts();
  const hero = banners.filter((b) => b.active && b.placement === "hero").sort((a, b) => a.order - b.order);

  return (
    <div className="container-page space-y-10 py-4 sm:space-y-14 sm:py-6">
      <div className="space-y-4">
        <HeroBanner banners={hero} />
        <TrustStrip />
      </div>
      {content.homeSections
        .filter((s) => s.active)
        .map((s) => (
          <Section key={s.id} section={s} products={products} />
        ))}
    </div>
  );
}
