"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, MessageCircle, PackageX, RotateCcw, ShieldCheck, Star, Truck, ZoomIn } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageLoader } from "@/components/shared/brand-loader";
import { Crumbs } from "@/components/shared/crumbs";
import { Form } from "@/components/shared/form";
import { ProductImage } from "@/components/shared/product-image";
import { RatingSummary, Stars } from "@/components/shared/rating";
import { SectionHeading } from "@/components/shared/section-heading";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useProduct, useRelatedProducts } from "@/hooks/queries/use-catalog";
import { reviewKeys, useProductReviews } from "@/hooks/queries/use-reviews";
import { useStoreSettings } from "@/hooks/queries/use-storefront";
import { useAuth } from "@/hooks/use-auth";
import { run } from "@/lib/feedback";
import { formatDate, initials, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { catalogKeys } from "@/hooks/queries/keys";
import { reviewsApi } from "@/services/api/reviews";
import type { ProductView } from "@/types";
import { ProductRail } from "./product-grid";
import { PurchasePanel } from "./purchase-panel";

function Gallery({ product }: { product: ProductView }) {
  const [index, setIndex] = useState(0);
  const [origin, setOrigin] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const src = product.images[Math.min(index, product.images.length - 1)] ?? "";

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row lg:self-start">
      <div className="no-scrollbar flex gap-2 overflow-x-auto lg:flex-col">
        {product.images.map((image, i) => (
          <button
            key={`${i}-${image.slice(-24)}`}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show image ${i + 1} of ${product.images.length}`}
            aria-current={i === index}
            className={cn("relative size-18 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition", i === index ? "border-ink" : "border-transparent hover:border-border")}
          >
            <ProductImage src={image} alt="" sizes="72px" />
          </button>
        ))}
      </div>
      <button
        type="button"
        className="group relative aspect-square min-w-0 flex-1 cursor-zoom-in overflow-hidden rounded-3xl border bg-muted"
        onClick={() => setLightbox(true)}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const box = e.currentTarget.getBoundingClientRect();
          setOrigin(`${((e.clientX - box.left) / box.width) * 100}% ${((e.clientY - box.top) / box.height) * 100}%`);
        }}
        onPointerLeave={() => setOrigin(null)}
        aria-label="Zoom product image"
      >
        <span className="absolute inset-0 transition-transform duration-200" style={{ transform: origin ? "scale(2)" : undefined, transformOrigin: origin ?? "center" }}>
          <ProductImage src={src} alt={product.name} sizes="(max-width: 1024px) 100vw, 620px" priority />
        </span>
        <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold shadow-card">
          <ZoomIn className="size-3.5" /> Hover or tap to zoom
        </span>
      </button>
      <Dialog open={lightbox} onOpenChange={setLightbox}>
        <DialogContent className="p-3 sm:max-w-2xl">
          <DialogTitle className="sr-only">{product.name}</DialogTitle>
          <DialogDescription className="sr-only">Enlarged product image</DialogDescription>
          <div className="relative aspect-square overflow-hidden rounded-lg">
            <ProductImage src={src} alt={product.name} sizes="(max-width: 700px) 100vw, 672px" className="object-contain" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReviewForm({ slug }: { slug: string }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [sent, setSent] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border p-5 text-sm">
        <p className="font-bold">Share your experience</p>
        <p className="mt-1 text-muted-foreground">Sign in to write a review for this product.</p>
        <Button asChild variant="dark" className="mt-4">
          <Link href="/login">Sign in to review</Link>
        </Button>
      </div>
    );
  }

  if (sent) {
    return <p className="rounded-2xl bg-brand-soft p-5 text-sm font-semibold text-brand-ink">Thanks! Your review will appear once our team approves it.</p>;
  }
  return (
    <Form
      className="space-y-3 rounded-2xl border p-5"
      onSubmit={async (e) => {
        const data = new FormData(e.currentTarget);
        const title = String(data.get("title")).trim();
        const comment = String(data.get("comment")).trim();
        const ok = await run(() => reviewsApi.create(slug, { rating, title, comment }), "Review submitted");
        if (ok) {
          setSent(true);
          queryClient.invalidateQueries({ queryKey: reviewKeys.all });
          queryClient.invalidateQueries({ queryKey: catalogKeys.product(slug) });
        }
      }}
    >
      <h3 className="font-bold">Write a review</h3>
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)} className="cursor-pointer p-0.5">
            <Star className={cn("size-6", n <= rating ? "fill-amber-400 text-amber-400" : "text-border")} />
          </button>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="rv-title">Headline</Label>
        <Input id="rv-title" name="title" maxLength={120} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="rv-comment">Your experience</Label>
        <Textarea id="rv-comment" name="comment" required minLength={10} rows={3} />
      </div>
      <Button type="submit" variant="dark">
        Submit review
      </Button>
    </Form>
  );
}

function Reviews({ product }: { product: ProductView }) {
  const { data } = useProductReviews(product.slug);
  const reviews = data?.reviews ?? [];
  const total = data?.count ?? product.reviewCount;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div>
        <div className="flex flex-wrap items-center gap-8 rounded-2xl bg-muted p-5">
          <div>
            <p className="text-4xl font-extrabold">{product.rating ? product.rating.toFixed(1) : "–"}</p>
            <Stars value={product.rating} />
            <p className="mt-1 text-xs text-muted-foreground">{total} reviews</p>
          </div>
          <ul className="min-w-48 flex-1 space-y-1">
            {[5, 4, 3, 2, 1].map((star) => {
              const share = reviews.length ? (reviews.filter((r) => r.rating === star).length / reviews.length) * 100 : 0;
              return (
                <li key={star} className="flex items-center gap-2 text-xs">
                  <span className="w-6">{star}★</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                    <span className="block h-full rounded-full bg-amber-400" style={{ width: `${share}%` }} />
                  </span>
                  <span className="w-8 text-right text-muted-foreground">{Math.round(share)}%</span>
                </li>
              );
            })}
          </ul>
        </div>
        {!reviews.length && <p className="py-8 text-sm text-muted-foreground">No reviews yet. Be the first to share how you use it.</p>}
        <ul className="divide-y">
          {reviews.map((r) => (
            <li key={r.id} className="py-5">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-ink">{initials(r.author)}</span>
                <div>
                  <p className="flex items-center gap-1 text-sm font-semibold">
                    {r.author}
                    {r.verified && <BadgeCheck className="size-4 text-brand-ink" aria-label="Verified buyer" />}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</p>
                </div>
                <Stars value={r.rating} className="ml-auto" />
              </div>
              <p className="mt-3 text-sm font-bold">{r.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{r.comment}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="self-start">
        <ReviewForm slug={product.slug} />
      </div>
    </div>
  );
}

export function ProductDetail({ slug }: { slug: string }) {
  const { data: product, isPending, isError } = useProduct(slug);
  const { data: related = [] } = useRelatedProducts(slug);
  const { data: settings } = useStoreSettings();
  const [tab, setTab] = useState("description");

  if (isPending) return <PageLoader />;
  if (isError || !product) {
    return (
      <div className="container-page py-10">
        <EmptyState icon={PackageX} title="This product is not available" description="It may have been removed or unpublished." action={{ label: "Browse all products", href: "/products" }} />
      </div>
    );
  }

  const inside = settings?.delivery.inside ?? 70;
  const outside = settings?.delivery.outside ?? 130;
  const freeThreshold = settings?.delivery.freeThreshold ?? 5000;
  const whatsapp = settings?.whatsapp ?? "";
  const returnPolicy = settings?.returnPolicy ?? "7-day return for defective, damaged or wrong items.";

  const perks = [
    [Truck, "Delivery", `Inside Dhaka ${money(inside)} (1–2 days), outside Dhaka ${money(outside)} (2–5 days). Free over ${money(freeThreshold)}.`],
    [ShieldCheck, "Warranty", product.warranty || "Ask us about warranty for this item."],
    [RotateCcw, "Returns", "7-day return for defective, damaged or wrong items."],
  ] as const;

  return (
    <div className="container-page py-6">
      <Crumbs
        items={[
          { label: "Home", href: "/" },
          { label: product.categoryName, href: `/categories/${product.categorySlug}` },
          { label: product.name },
        ]}
      />

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <Gallery product={product} />
        <div className="min-w-0">
          <Link href={`/brands/${product.brandSlug}`} className="text-sm font-bold text-brand-ink hover:underline">
            {product.brandName}
          </Link>
          <h1 className="mt-1 text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl">{product.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <button
              type="button"
              className="cursor-pointer"
              onClick={() => {
                setTab("reviews");
                document.getElementById("product-tabs")?.scrollIntoView();
              }}
              aria-label="Read reviews"
            >
              <RatingSummary rating={product.rating} count={product.reviewCount} />
            </button>
            <span className="text-xs text-muted-foreground">SKU: {product.sku}</span>
            {product.sold > 0 && <span className="text-xs text-muted-foreground">{product.sold} sold</span>}
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{product.shortDescription}</p>
          <div className="mt-5">
            <PurchasePanel product={product} />
          </div>
          {whatsapp && (
            <Button asChild variant="outline" size="lg" className="mt-3 w-full">
              <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hi, I want to order: ${product.name} (${product.sku})`)}`} target="_blank" rel="noreferrer">
                <MessageCircle className="text-emerald-600" /> Order on WhatsApp
              </a>
            </Button>
          )}
          <ul className="mt-5 divide-y rounded-2xl border">
            {perks.map(([Icon, title, text]) => (
              <li key={title} className="flex gap-3 p-4">
                <Icon className="size-5 shrink-0 text-brand-ink" />
                <div>
                  <p className="text-sm font-bold">{title}</p>
                  <p className="text-xs text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Tabs id="product-tabs" value={tab} onValueChange={setTab} className="mt-12 scroll-mt-44">
        <TabsList variant="line" className="no-scrollbar w-full justify-start gap-4 overflow-x-auto border-b pb-1">
          {[
            ["description", "Description"],
            ["specs", "Specifications"],
            ["warranty", "Warranty & delivery"],
            ["reviews", `Reviews (${product.reviewCount})`],
          ].map(([value, label]) => (
            <TabsTrigger key={value} value={value} className="flex-none px-1 text-sm font-bold">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="description" className="pt-4">
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{product.description}</p>
          {product.features.length > 0 && (
            <>
              <h2 className="mt-6 font-bold">Key features</h2>
              <ul className="mt-3 grid max-w-3xl gap-2 sm:grid-cols-2">
                {product.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 rounded-xl bg-muted p-3 text-sm">
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand-ink" />
                    {f}
                  </li>
                ))}
              </ul>
            </>
          )}
        </TabsContent>
        <TabsContent value="specs" className="pt-4">
          {product.specifications.length ? (
            <dl className="max-w-3xl overflow-hidden rounded-2xl border">
              {[{ label: "Brand", value: product.brandName }, ...product.specifications].map((sp) => (
                <div key={sp.label} className="grid grid-cols-[10rem_1fr] gap-3 px-4 py-3 text-sm odd:bg-muted">
                  <dt className="font-semibold">{sp.label}</dt>
                  <dd className="text-muted-foreground">{sp.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Specifications are being added.</p>
          )}
        </TabsContent>
        <TabsContent value="warranty" className="max-w-3xl space-y-4 pt-4 text-sm text-muted-foreground">
          <div>
            <h2 className="font-bold text-foreground">Warranty</h2>
            <p className="mt-1">{product.warranty} Keep the box and invoice; physical and liquid damage is not covered.</p>
          </div>
          <div>
            <h2 className="font-bold text-foreground">Delivery</h2>
            <p className="mt-1">We confirm by phone, pack within one working day and deliver through courier partners to all 64 districts.</p>
          </div>
          <div>
            <h2 className="font-bold text-foreground">Returns</h2>
            <p className="mt-1 whitespace-pre-line">{returnPolicy}</p>
          </div>
        </TabsContent>
        <TabsContent value="reviews" className="pt-4">
          <Reviews product={product} />
        </TabsContent>
      </Tabs>

      {related.length > 0 && (
        <section className="mt-14">
          <SectionHeading title="You may also like" href="/products" />
          <ProductRail products={related} />
        </section>
      )}
    </div>
  );
}
