"use client";

import { PackageX, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAdminAction, useAdminBrands, useAdminCategories, useAdminProduct } from "@/hooks/queries/use-admin";
import { money, slugify, uid } from "@/lib/format";
import { type Errors, focusFirstError } from "@/lib/validate";
import type { BrandWithCount, CategoryWithCount } from "@/lib/api/catalog-types";
import { adminCatalog, type AdminProduct } from "@/services/api/admin";
import type { Product, ProductStatus } from "@/types";
import type { ProductInput } from "@/types/admin";
import { combine, Load } from "./load";
import { ImageUploader, NumberInput, PageHeader, Panel, SelectBox, Toggle } from "./ui-kit";

type Draft = Omit<ProductInput, "regularPrice" | "costPrice" | "stock" | "features"> & {
  regularPrice: number | null;
  costPrice: number | null;
  stock: number | null;
  features: string;
};

const blank: Draft = {
  name: "",
  slug: "",
  sku: "",
  brandId: "",
  categoryId: "",
  images: [],
  shortDescription: "",
  description: "",
  features: "",
  specifications: [{ label: "", value: "" }],
  warranty: "7 days replacement warranty",
  regularPrice: null,
  salePrice: null,
  costPrice: null,
  stock: null,
  variantLabel: "",
  variants: [],
  status: "active",
  featured: false,
  bestSeller: false,
  newArrival: true,
};

/** Only the editable fields: the API returns computed ones (price, rating…) as well. */
const toDraft = (p: Product): Draft => ({
  ...(Object.fromEntries(Object.keys(blank).map((key) => [key, p[key as keyof Product]])) as unknown as Draft),
  features: p.features.join("\n"),
});

function Form({ product, brands, categories }: { product?: AdminProduct; brands: BrandWithCount[]; categories: CategoryWithCount[] }) {
  const router = useRouter();
  const act = useAdminAction();
  const [draft, setDraft] = useState<Draft>(() => (product ? toDraft(product) : blank));
  const [errors, setErrors] = useState<Errors<Draft>>({});
  const [busy, setBusy] = useState(false);
  // New products derive the slug from the name until the owner types their own.
  const [slugTouched, setSlugTouched] = useState(Boolean(product));

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const hasVariants = draft.variants.length > 0;
  const price = draft.salePrice ?? draft.regularPrice ?? 0;
  const margin = price && draft.costPrice !== null ? price - draft.costPrice : null;

  const categoryOptions = categories
    .filter((c) => !c.parentId)
    .flatMap((root) => [
      { value: root.id, label: root.name },
      ...categories.filter((c) => c.parentId === root.id).map((c) => ({ value: c.id, label: `${root.name} › ${c.name}` })),
    ]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const next: Errors<Draft> = {};
    if (draft.name.trim().length < 3) next.name = "Give the product a descriptive name.";
    if (!draft.sku.trim()) next.sku = "A SKU is required for stock tracking.";
    if (!draft.brandId) next.brandId = "Choose a brand.";
    if (!draft.categoryId) next.categoryId = "Choose a category.";
    if (!draft.regularPrice) next.regularPrice = "Enter a price above zero.";
    if (draft.salePrice !== null && draft.regularPrice && (draft.salePrice <= 0 || draft.salePrice >= draft.regularPrice))
      next.salePrice = "Sale price must be below the regular price.";
    if (!hasVariants && draft.stock === null) next.stock = "Enter the stock quantity.";
    if (!draft.images.length) next.images = "Add at least one image.";
    if (hasVariants && (!draft.variantLabel.trim() || draft.variants.some((v) => !v.name.trim())))
      next.variants = "Name the option type and every variant.";
    else if (hasVariants && draft.variants.some((v) => price + v.priceDelta <= 0)) next.variants = "A variant price adjustment takes the price to zero or below.";
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Please fix the highlighted fields.");
      return focusFirstError(form);
    }

    setBusy(true);
    const ok = await act(
      () =>
        adminCatalog.saveProduct(
          {
            ...draft,
            name: draft.name.trim(),
            sku: draft.sku.trim(),
            regularPrice: draft.regularPrice!,
            costPrice: draft.costPrice ?? 0,
            stock: draft.stock ?? 0,
            variantLabel: hasVariants ? draft.variantLabel.trim() : "",
            features: draft.features.split("\n").map((f) => f.trim()).filter(Boolean),
            specifications: draft.specifications.filter((s) => s.label.trim() && s.value.trim()),
          },
          product?.id,
        ),
      product ? "Product updated" : "Product added",
    );
    if (ok) router.push("/admin/products");
    else setBusy(false);
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader title={product ? "Edit product" : "Add product"} description={product?.name ?? "Fill in the details shoppers will see."}>
        <Button asChild variant="outline" className="h-10">
          <Link href="/admin/products">Cancel</Link>
        </Button>
        <Button type="submit" className="h-10" loading={busy}>
          {busy ? "Saving…" : "Save product"}
        </Button>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <Panel title="Basics">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product name" error={errors.name} className="sm:col-span-2">
                {(p) => (
                  <Input
                    {...p}
                    value={draft.name}
                    onChange={(e) => {
                      set("name", e.target.value);
                      if (!slugTouched) set("slug", slugify(e.target.value));
                    }}
                  />
                )}
              </Field>
              <Field label="SKU" error={errors.sku}>
                {(p) => <Input {...p} value={draft.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} placeholder="ZG-BRD-1001" />}
              </Field>
              <Field label="Slug" hint={`/products/${draft.slug || "product-name"}`}>
                {(p) => (
                  <Input
                    {...p}
                    value={draft.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value);
                    }}
                    onBlur={() => set("slug", slugify(draft.slug))}
                  />
                )}
              </Field>
              <Field label="Short description" className="sm:col-span-2">
                {(p) => <Input {...p} value={draft.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} />}
              </Field>
              <Field label="Description" className="sm:col-span-2">
                {(p) => <Textarea {...p} rows={5} value={draft.description} onChange={(e) => set("description", e.target.value)} />}
              </Field>
              <Field label="Key features" hint="One per line." className="sm:col-span-2">
                {(p) => <Textarea {...p} rows={4} value={draft.features} onChange={(e) => set("features", e.target.value)} />}
              </Field>
            </div>
          </Panel>

          <Panel title="Images" description="The first image is the cover. Images are uploaded as soon as you pick them.">
            <div aria-invalid={Boolean(errors.images)} tabIndex={errors.images ? -1 : undefined}>
              <ImageUploader kind="products" label="Product images" images={draft.images} onChange={(images) => set("images", images)} />
            </div>
            {errors.images && <p className="mt-2 text-xs font-medium text-destructive">{errors.images}</p>}
          </Panel>

          <Panel title="Pricing & stock">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Regular price (৳)" error={errors.regularPrice}>
                {(p) => <NumberInput {...p} value={draft.regularPrice} onChange={(v) => set("regularPrice", v)} />}
              </Field>
              <Field label="Sale price (৳)" error={errors.salePrice} hint="Leave empty for none.">
                {(p) => <NumberInput {...p} value={draft.salePrice} onChange={(v) => set("salePrice", v)} />}
              </Field>
              <Field label="Cost price (৳)" hint={margin === null ? "Private to you." : `Margin ${money(margin)} (${Math.round((margin / price) * 100)}%)`}>
                {(p) => <NumberInput {...p} value={draft.costPrice} onChange={(v) => set("costPrice", v)} />}
              </Field>
              <Field label="Stock quantity" error={errors.stock} hint={hasVariants ? "Total of all variants." : undefined}>
                {(p) => (
                  <NumberInput
                    {...p}
                    disabled={hasVariants}
                    value={hasVariants ? draft.variants.reduce((s, v) => s + v.stock, 0) : draft.stock}
                    onChange={(v) => set("stock", v)}
                  />
                )}
              </Field>
            </div>
          </Panel>

          <Panel
            title="Variants"
            description="Colours, sizes or storage options. Each keeps its own stock."
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => set("variants", [...draft.variants, { id: uid("v"), name: "", priceDelta: 0, stock: 0 }])}>
                <Plus /> Add variant
              </Button>
            }
          >
            {hasVariants ? (
              <div className="space-y-3">
                <Field label="Option type">
                  {(p) => <Input {...p} aria-invalid={Boolean(errors.variants)} placeholder="Color" value={draft.variantLabel} onChange={(e) => set("variantLabel", e.target.value)} />}
                </Field>
                <div className="hidden grid-cols-[1fr_8rem_7rem_2.25rem] gap-2 text-xs font-semibold text-muted-foreground sm:grid">
                  <span>Name</span>
                  <span>Price ± (৳)</span>
                  <span>Stock</span>
                </div>
                {draft.variants.map((v, i) => {
                  const update = (changes: Partial<typeof v>) => set("variants", draft.variants.map((x) => (x.id === v.id ? { ...x, ...changes } : x)));
                  return (
                    <div key={v.id} className="grid grid-cols-[1fr_1fr_2.25rem] gap-2 sm:grid-cols-[1fr_8rem_7rem_2.25rem]">
                      <Input className="col-span-3 sm:col-span-1" aria-label={`Variant ${i + 1} name`} placeholder="Black" value={v.name} onChange={(e) => update({ name: e.target.value })} />
                      <Input type="number" aria-label={`Variant ${i + 1} price adjustment`} value={v.priceDelta} onChange={(e) => update({ priceDelta: Number(e.target.value) })} />
                      <NumberInput aria-label={`Variant ${i + 1} stock`} value={v.stock} onChange={(n) => update({ stock: n ?? 0 })} />
                      <Button type="button" variant="ghost" size="icon" className="text-destructive" aria-label={`Remove variant ${i + 1}`} onClick={() => set("variants", draft.variants.filter((x) => x.id !== v.id))}>
                        <Trash2 />
                      </Button>
                    </div>
                  );
                })}
                {errors.variants && <p className="text-xs font-medium text-destructive">{errors.variants}</p>}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">This product has a single version.</p>
            )}
          </Panel>

          <Panel
            title="Specifications"
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => set("specifications", [...draft.specifications, { label: "", value: "" }])}>
                <Plus /> Add row
              </Button>
            }
          >
            <div className="space-y-2">
              {draft.specifications.map((s, i) => {
                const update = (changes: Partial<typeof s>) => set("specifications", draft.specifications.map((x, j) => (j === i ? { ...x, ...changes } : x)));
                return (
                  <div key={i} className="grid grid-cols-[1fr_1.5fr_2.25rem] gap-2">
                    <Input aria-label={`Specification ${i + 1} name`} placeholder="Battery" value={s.label} onChange={(e) => update({ label: e.target.value })} />
                    <Input aria-label={`Specification ${i + 1} value`} placeholder="30 hours" value={s.value} onChange={(e) => update({ value: e.target.value })} />
                    <Button type="button" variant="ghost" size="icon" aria-label={`Remove specification ${i + 1}`} onClick={() => set("specifications", draft.specifications.filter((_, j) => j !== i))}>
                      <Trash2 />
                    </Button>
                  </div>
                );
              })}
              {!draft.specifications.length && <p className="text-sm text-muted-foreground">No specifications yet.</p>}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Visibility">
            <div className="space-y-4">
              <Field label="Product status" hint="Only active products appear in the store.">
                {(p) => (
                  <SelectBox
                    {...p}
                    value={draft.status}
                    onChange={(v) => set("status", v as ProductStatus)}
                    options={[
                      { value: "active", label: "Active" },
                      { value: "draft", label: "Draft" },
                      { value: "archived", label: "Archived" },
                    ]}
                  />
                )}
              </Field>
              <div>
                <Toggle label="Featured product" checked={draft.featured} onChange={(v) => set("featured", v)} />
                <Toggle label="Best seller" checked={draft.bestSeller} onChange={(v) => set("bestSeller", v)} />
                <Toggle label="New arrival" checked={draft.newArrival} onChange={(v) => set("newArrival", v)} />
              </div>
            </div>
          </Panel>
          <Panel title="Organisation">
            <div className="space-y-4">
              <Field label="Brand" error={errors.brandId}>
                {(p) => <SelectBox {...p} value={draft.brandId} onChange={(v) => set("brandId", v)} options={brands.map((b) => ({ value: b.id, label: b.name }))} />}
              </Field>
              <Field label="Category" error={errors.categoryId}>
                {(p) => <SelectBox {...p} value={draft.categoryId} onChange={(v) => set("categoryId", v)} options={categoryOptions} />}
              </Field>
              <Field label="Warranty information">
                {(p) => <Textarea {...p} rows={2} value={draft.warranty} onChange={(e) => set("warranty", e.target.value)} />}
              </Field>
            </div>
          </Panel>
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            {busy ? "Saving…" : "Save product"}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function ProductFormView({ id }: { id?: string }) {
  const lists = combine(useAdminBrands(), useAdminCategories());
  const product = useAdminProduct(id);
  return (
    <Load query={lists}>
      {([brands, categories]) =>
        id ? (
          <Load query={product} notFound={{ icon: PackageX, title: "Product not found", action: { label: "Back to products", href: "/admin/products" } }}>
            {(data) => <Form key={id} product={data} brands={brands} categories={categories} />}
          </Load>
        ) : (
          <Form key="new" brands={brands} categories={categories} />
        )
      }
    </Load>
  );
}
