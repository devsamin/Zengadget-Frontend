"use client";

import { BadgeCheck, Flame, Headset, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductGrid, ProductRail } from "@/components/products/product-grid";
import { PageLoader } from "@/components/shared/brand-loader";
import { ProductImage } from "@/components/shared/product-image";
import { Stars } from "@/components/shared/rating";
import { SectionHeading } from "@/components/shared/section-heading";
import { useCategories } from "@/hooks/queries/use-catalog";
import { useHomePage, useStoreSettings } from "@/hooks/queries/use-storefront";
import { initials, money } from "@/lib/format";
import { mapBrand, mapCategory, mapProduct } from "@/services/api/catalog";
import type { ApiHeroBanner, ApiHomeReview, ApiHomeSection } from "@/services/api/storefront";
import type { Banner } from "@/types";
import { HeroBanner, PromoBanners, WideBanner } from "./banners";
import { Countdown } from "./countdown";
import { Newsletter } from "./newsletter";

function mapBanner(b: ApiHeroBanner): Banner {
  return {
    id: String(b.id),
    placement: b.placement as Banner["placement"],
    eyebrow: b.eyebrow,
    title: b.title,
    subtitle: b.subtitle,
    ctaLabel: b.ctaLabel,
    href: b.href,
    image: b.image,
    theme: b.theme,
    active: b.active,
    order: b.order,
  };
}

function TrustStrip() {
  const { data: settings } = useStoreSettings();
  const freeThreshold = settings?.delivery.freeThreshold ?? 5000;
  const items = [
    [ShieldCheck, "100% genuine", "Sourced from authorised channels"],
    [Truck, "Nationwide delivery", `Free over ${money(freeThreshold)}`],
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

function CategoryTiles({ section }: { section: ApiHomeSection }) {
  const categories = (section.categories ?? []).map(mapCategory);
  if (!categories.length) return null;
  return (
    <section>
      <SectionHeading title={section.title} href="/categories" linkLabel="All categories" />
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0 lg:gap-4">
        {categories.map((c) => (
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

function FlashSection({ section }: { section: ApiHomeSection }) {
  const deals = (section.products ?? []).map(mapProduct);
  // Evaluate "is the sale still live" against a mount-time clock, not during render,
  // so server and first client paint agree; it re-checks once mounted and hides if expired.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(id);
  }, []);
  const endsAtMs = section.endsAt ? new Date(section.endsAt).getTime() : null;
  const live = endsAtMs === null ? false : now === null ? true : endsAtMs > now;
  if (!live || !deals.length) return null;
  return (
    <section className="overflow-hidden rounded-3xl bg-ink p-4 sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            <Flame className="size-7 fill-brand text-brand" /> {section.title}
          </h2>
          {section.subtitle && <p className="mt-1 text-sm text-white/60">{section.subtitle}</p>}
        </div>
        {section.endsAt && <Countdown endsAt={section.endsAt} />}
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

function BrandShowcase({ section }: { section: ApiHomeSection }) {
  const brands = (section.brands ?? []).map(mapBrand).filter((b) => b.active).slice(0, 18);
  if (!brands.length) return null;
  return (
    <section>
      <SectionHeading title={section.title} href="/brands" linkLabel="All brands" />
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
        {brands.map((b) => (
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

function Testimonials({ section }: { section: ApiHomeSection }) {
  const picks = (section.reviews ?? []).slice(0, 4);
  if (!picks.length) return null;
  return (
    <section>
      <SectionHeading title={section.title} subtitle="Recent reviews from shoppers" />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {picks.map((r: ApiHomeReview) => (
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
                <p className="truncate text-xs text-muted-foreground">{r.productName}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProductSection({ section, href }: { section: ApiHomeSection; href: string }) {
  const list = (section.products ?? []).map(mapProduct);
  if (!list.length) return null;
  return (
    <section>
      <SectionHeading title={section.title} href={href} />
      <ProductGrid products={list.slice(0, 10)} className="lg:grid-cols-5" />
    </section>
  );
}

function CategoryRow({ section }: { section: ApiHomeSection }) {
  const { data: categories } = useCategories();
  const list = (section.products ?? []).map(mapProduct);
  if (!list.length) return null;
  // Link to the section's own category: its products may come from sub-categories.
  const slug = categories?.find((c) => c.id === String(section.categoryId))?.slug;
  return (
    <section>
      <SectionHeading title={section.title} href={slug ? `/categories/${slug}` : "/products"} />
      <ProductRail products={list.slice(0, 10)} />
    </section>
  );
}

function Section({ section }: { section: ApiHomeSection }) {
  switch (section.type) {
    case "categories":
      return <CategoryTiles section={section} />;
    case "flash":
      return <FlashSection section={section} />;
    case "newArrivals":
      return <ProductSection section={section} href="/products?sort=newest" />;
    case "bestSellers":
      return <ProductSection section={section} href="/products?sort=popular" />;
    case "featured":
      return <ProductSection section={section} href="/products" />;
    case "category":
      return <CategoryRow section={section} />;
    case "promo":
      return <PromoBanners banners={(section.banners ?? []).map(mapBanner)} />;
    case "wide":
      return <WideBanner banners={(section.banners ?? []).map(mapBanner)} />;
    case "brands":
      return <BrandShowcase section={section} />;
    case "reviews":
      return <Testimonials section={section} />;
    case "newsletter":
      return <Newsletter title={section.title} />;
    default:
      return null;
  }
}

export function HomeView() {
  const { data, isPending } = useHomePage();

  if (isPending) return <PageLoader />;
  // A failed background refetch keeps the page already on screen.
  if (!data) {
    return (
      <div className="container-page py-20 text-center text-sm text-muted-foreground">
        We couldn&apos;t load the homepage. Please refresh to try again.
      </div>
    );
  }

  const hero = data.hero.filter((b) => b.active).map(mapBanner);

  return (
    <div className="container-page space-y-10 py-4 sm:space-y-14 sm:py-6">
      <div className="space-y-4">
        <HeroBanner banners={hero} />
        <TrustStrip />
      </div>
      {data.sections
        // Only an explicit `false` hides a section; the API lists active sections only.
        .filter((s) => s.active !== false)
        .map((s) => (
          <Section key={s.id} section={s} />
        ))}
    </div>
  );
}
