"use client";

import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductImage } from "@/components/shared/product-image";
import { cn } from "@/lib/utils";
import type { Banner, BannerTheme } from "@/types";

const themes: Record<BannerTheme, { box: string; eyebrow: string; sub: string; cta: string }> = {
  dark: { box: "bg-ink text-white", eyebrow: "bg-white/10 text-brand", sub: "text-white/70", cta: "bg-brand text-ink hover:bg-brand-hover" },
  lime: { box: "bg-brand text-ink", eyebrow: "bg-ink text-brand", sub: "text-ink/75", cta: "bg-ink text-white hover:bg-ink/85" },
  light: { box: "bg-[#eeefec] text-ink", eyebrow: "bg-white text-brand-ink", sub: "text-ink/65", cta: "bg-ink text-white hover:bg-ink/85" },
};

export function HeroBanner({ banners }: { banners: Banner[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const total = banners.length;
  const current = total ? ((index % total) + total) % total : 0;

  useEffect(() => {
    if (paused || hovering || total < 2) return;
    const id = window.setTimeout(() => setIndex((i) => i + 1), 6000);
    return () => window.clearTimeout(id);
  }, [index, paused, hovering, total]);

  if (!total) return null;
  const banner = banners[current];
  // Every hero slide shares one background, whatever theme the banner was saved with.
  const theme = themes.light;
  const control = "grid size-9 cursor-pointer place-items-center rounded-full bg-white/90 text-ink shadow-card transition hover:bg-white";

  return (
    <section
      className="relative overflow-hidden rounded-3xl"
      aria-roledescription="carousel"
      aria-label="Featured offers"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <div key={banner.id} className={cn("grid min-h-[30rem] animate-in fade-in-0 duration-700 md:min-h-[26rem] md:grid-cols-2", theme.box)}>
        <div className="order-2 flex flex-col items-start justify-center px-6 pt-6 pb-20 sm:px-10 md:order-1 md:py-12 lg:pl-14">
          <span className={cn("rounded-full px-3 py-1 text-xs font-bold", theme.eyebrow)}>{banner.eyebrow}</span>
          <h1 className="mt-4 max-w-md text-3xl leading-[1.08] font-extrabold tracking-tight text-balance sm:text-4xl lg:text-5xl">{banner.title}</h1>
          <p className={cn("mt-4 max-w-sm text-sm sm:text-base", theme.sub)}>{banner.subtitle}</p>
          <Link href={banner.href} className={cn("mt-6 inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-bold transition", theme.cta)}>
            {banner.ctaLabel} <ArrowRight className="size-4" />
          </Link>
        </div>
        {/* Square frame plus contain: the whole product stays visible. Bottom padding keeps it clear of the slide controls. */}
        <div className="order-1 flex items-center justify-center px-4 pt-4 md:order-2 md:px-6 md:pt-6 md:pb-20">
          <div className="relative aspect-square w-full max-w-[22rem] overflow-hidden rounded-2xl md:max-w-[25rem]">
            <ProductImage src={banner.image} alt="" sizes="(max-width: 768px) 352px, 400px" priority={current === 0} className="object-contain" />
          </div>
        </div>
      </div>

      {total > 1 && (
        <div className="absolute right-6 bottom-6 flex items-center gap-2">
          <div className="mr-2 flex gap-1.5 rounded-full bg-black/35 p-2">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setIndex(i)}
                className={cn("h-1.5 cursor-pointer rounded-full transition-all", i === current ? "w-6 bg-brand" : "w-1.5 bg-white/70")}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === current}
              />
            ))}
          </div>
          <button type="button" className={control} onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play slideshow" : "Pause slideshow"}>
            {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
          </button>
          <button type="button" className={control} onClick={() => setIndex(current - 1)} aria-label="Previous slide">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" className={control} onClick={() => setIndex(current + 1)} aria-label="Next slide">
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </section>
  );
}

export function PromoBanners({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <div className={cn("grid gap-4", banners.length > 2 ? "md:grid-cols-3" : banners.length === 2 && "md:grid-cols-2")}>
      {banners.map((b) => {
        const theme = themes[b.theme];
        return (
          <Link key={b.id} href={b.href} className={cn("group relative flex min-h-44 overflow-hidden rounded-2xl", theme.box)}>
            <span className="flex flex-1 flex-col justify-center p-5 pr-2 lg:p-6">
              <span className={cn("self-start rounded-full px-2.5 py-0.5 text-[11px] font-bold", theme.eyebrow)}>{b.eyebrow}</span>
              <span className="mt-3 text-lg leading-tight font-extrabold text-balance">{b.title}</span>
              <span className={cn("mt-1 text-xs", theme.sub)}>{b.subtitle}</span>
              <span className="mt-3 flex items-center gap-1 text-sm font-bold">
                {b.ctaLabel} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </span>
            </span>
            <span className="relative m-3 w-[40%] overflow-hidden rounded-xl">
              <ProductImage src={b.image} alt="" sizes="220px" className="transition duration-500 group-hover:scale-105" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function WideBanner({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <div className="space-y-4">
      {banners.map((b) => {
        const theme = themes[b.theme];
        return (
          <div key={b.id} className={cn("grid overflow-hidden rounded-3xl md:grid-cols-[1.2fr_1fr]", theme.box)}>
            <div className="flex flex-col items-start justify-center p-7 sm:p-12">
              <span className={cn("rounded-full px-3 py-1 text-xs font-bold", theme.eyebrow)}>{b.eyebrow}</span>
              <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-balance sm:text-4xl">{b.title}</h2>
              <p className={cn("mt-3 max-w-md text-sm", theme.sub)}>{b.subtitle}</p>
              <Link href={b.href} className={cn("mt-6 inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-bold transition", theme.cta)}>
                {b.ctaLabel} <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="relative min-h-56">
              <ProductImage src={b.image} alt="" sizes="(max-width: 768px) 100vw, 560px" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
