"use client";

import { CornerDownRight, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { CATEGORY_ICONS, CategoryIcon } from "@/components/shared/category-icon";
import { Confirm } from "@/components/shared/confirm-button";
import { Field } from "@/components/shared/field";
import { ProductImage } from "@/components/shared/product-image";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAdminAction, useAdminBrands, useAdminCategories } from "@/hooks/queries/use-admin";
import type { BrandWithCount, CategoryWithCount } from "@/lib/api/catalog-types";
import { categoryFamily } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { adminCatalog } from "@/services/api/admin";
import type { BrandInput, CategoryInput } from "@/types/admin";
import { type Column, DataTable } from "./data-table";
import { Load } from "./load";
import { ImageUploader, PageHeader, SelectBox, Toggle } from "./ui-kit";

export function FormDialog({
  title,
  description,
  onClose,
  onSubmit,
  children,
  submitLabel = "Save",
}: {
  title: string;
  description?: string;
  onClose: () => void;
  onSubmit: (form: HTMLFormElement) => void;
  children: React.ReactNode;
  submitLabel?: string;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-5 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
          <DialogDescription className={description ? undefined : "sr-only"}>{description ?? title}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(e.currentTarget);
          }}
          className="space-y-4"
        >
          {children}
          <DialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">{submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CategoryDialog({ category, categories, onClose }: { category: CategoryInput; categories: CategoryWithCount[]; onClose: () => void }) {
  const act = useAdminAction();
  const [draft, setDraft] = useState(category);
  const blocked = new Set(draft.id ? categoryFamily(categories, draft.id) : []);
  const set = (changes: Partial<CategoryInput>) => setDraft((d) => ({ ...d, ...changes }));

  return (
    <FormDialog
      title={category.id ? "Edit category" : "New category"}
      onClose={onClose}
      onSubmit={async () => {
        if (await act(() => adminCatalog.saveCategory({ ...draft, name: draft.name.trim() }), "Category saved")) onClose();
      }}
    >
      <Field label="Name">{(p) => <Input {...p} required minLength={2} value={draft.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
      <Field label="Slug" hint="Leave empty to generate from the name.">
        {(p) => <Input {...p} value={draft.slug} onChange={(e) => set({ slug: e.target.value })} />}
      </Field>
      <Field label="Description">{(p) => <Textarea {...p} rows={2} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Parent category">
          {(p) => (
            <SelectBox
              {...p}
              value={draft.parentId ?? "none"}
              onChange={(v) => set({ parentId: v === "none" ? null : v })}
              options={[{ value: "none", label: "None (top level)" }, ...categories.filter((c) => !c.parentId && !blocked.has(c.id)).map((c) => ({ value: c.id, label: c.name }))]}
            />
          )}
        </Field>
        <Field label="Icon">
          {(p) => (
            <SelectBox
              {...p}
              value={draft.icon}
              onChange={(icon) => set({ icon })}
              options={Object.keys(CATEGORY_ICONS).map((name) => ({ value: name, label: name.replace(/([a-z])([A-Z0-9])/g, "$1 $2") }))}
            />
          )}
        </Field>
      </div>
      <ImageUploader kind="categories" label="Category image" max={1} images={draft.image ? [draft.image] : []} onChange={(images) => set({ image: images[0] ?? "" })} />
      <Toggle label="Visible in store" description="Hiding also hides its sub-categories and products." checked={draft.visible} onChange={(visible) => set({ visible })} />
    </FormDialog>
  );
}

export function CategoriesAdmin() {
  return <Load query={useAdminCategories()}>{(categories) => <Categories categories={categories} />}</Load>;
}

function Categories({ categories }: { categories: CategoryWithCount[] }) {
  const act = useAdminAction();
  const [editing, setEditing] = useState<CategoryInput | null>(null);
  // Parents followed by their children, so the hierarchy reads top to bottom.
  const ordered = categories.filter((c) => !c.parentId).flatMap((root) => [root, ...categories.filter((c) => c.parentId === root.id)]);
  const productCount = (id: string) => {
    const family = new Set(categoryFamily(categories, id));
    return categories.filter((c) => family.has(c.id)).reduce((sum, c) => sum + c.productCount, 0);
  };

  const columns: Column<CategoryWithCount>[] = [
    {
      key: "name",
      header: "Category",
      cell: (c) => (
        <div className={cn("flex min-w-56 items-center gap-3", c.parentId && "pl-6")}>
          {c.parentId && <CornerDownRight className="size-4 text-muted-foreground" />}
          <span className="relative size-10 shrink-0 overflow-hidden rounded-lg border">
            <ProductImage src={c.image} alt="" sizes="40px" />
          </span>
          <CategoryIcon name={c.icon} className="size-4 shrink-0 text-brand-ink" />
          <span>
            <span className={cn("block", c.parentId ? "font-medium" : "font-bold")}>{c.name}</span>
            <span className="text-xs text-muted-foreground">/{c.slug}</span>
          </span>
        </div>
      ),
    },
    { key: "count", header: "Products", align: "right", cell: (c) => productCount(c.id) },
    { key: "status", header: "Visibility", cell: (c) => <StatusBadge status={c.visible ? "visible" : "hidden"} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (c) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon-sm" aria-label={`${c.visible ? "Hide" : "Show"} ${c.name}`} onClick={() => act(() => adminCatalog.saveCategory({ ...c, visible: !c.visible }), c.visible ? "Category hidden" : "Category visible")}>
            {c.visible ? <Eye /> : <EyeOff />}
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}>
            <Pencil />
          </Button>
          <Confirm
            trigger={
              <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete ${c.name}`}>
                <Trash2 />
              </Button>
            }
            title={`Delete “${c.name}”?`}
            description="A category can only be deleted once it has no products or sub-categories."
            onConfirm={() => act(() => adminCatalog.removeCategory(c.id), "Category deleted")}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Categories" description="Organise the catalogue into parent and child categories.">
        <Button className="h-10" onClick={() => setEditing({ name: "", slug: "", description: "", image: "", icon: "Package", parentId: null, visible: true })}>
          <Plus /> New category
        </Button>
      </PageHeader>
      <DataTable rows={ordered} columns={columns} rowKey={(c) => c.id} searchText={(c) => `${c.name} ${c.slug}`} searchPlaceholder="Search categories" pageSize={15} />
      {editing && <CategoryDialog category={editing} categories={categories} onClose={() => setEditing(null)} />}
    </>
  );
}

function BrandDialog({ brand, onClose }: { brand: BrandInput; onClose: () => void }) {
  const act = useAdminAction();
  const [draft, setDraft] = useState(brand);
  const set = (changes: Partial<BrandInput>) => setDraft((d) => ({ ...d, ...changes }));
  return (
    <FormDialog
      title={brand.id ? "Edit brand" : "New brand"}
      onClose={onClose}
      onSubmit={async () => {
        if (await act(() => adminCatalog.saveBrand({ ...draft, name: draft.name.trim() }), "Brand saved")) onClose();
      }}
    >
      <Field label="Brand name">{(p) => <Input {...p} required minLength={2} value={draft.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
      <Field label="Description">{(p) => <Textarea {...p} rows={3} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
      <ImageUploader kind="brands" label="Brand logo" max={1} images={draft.logo ? [draft.logo] : []} onChange={(images) => set({ logo: images[0] ?? "" })} />
      <Toggle label="Active" description="Inactive brands and their products are hidden from the store." checked={draft.active} onChange={(active) => set({ active })} />
    </FormDialog>
  );
}

export function BrandsAdmin() {
  return <Load query={useAdminBrands()}>{(brands) => <Brands brands={brands} />}</Load>;
}

function Brands({ brands }: { brands: BrandWithCount[] }) {
  const act = useAdminAction();
  const [editing, setEditing] = useState<BrandInput | null>(null);
  const columns: Column<BrandWithCount>[] = [
    {
      key: "name",
      header: "Brand",
      sort: (b) => b.name,
      cell: (b) => (
        <div className="flex min-w-56 items-center gap-3">
          <span className="relative grid h-11 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border text-xs font-extrabold">
            {b.logo ? <ProductImage src={b.logo} alt="" sizes="64px" className="object-contain p-1" /> : b.name.slice(0, 3).toUpperCase()}
          </span>
          <span>
            <span className="block font-bold">{b.name}</span>
            <span className="block max-w-md truncate text-xs text-muted-foreground">{b.description}</span>
          </span>
        </div>
      ),
    },
    { key: "count", header: "Products", align: "right", sort: (b) => b.productCount, cell: (b) => b.productCount },
    { key: "status", header: "Status", sort: (b) => String(b.active), cell: (b) => <StatusBadge status={b.active ? "active" : "inactive"} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (b) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${b.name}`} onClick={() => setEditing(b)}>
            <Pencil />
          </Button>
          <Confirm
            trigger={
              <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete ${b.name}`}>
                <Trash2 />
              </Button>
            }
            title={`Delete “${b.name}”?`}
            description="A brand can only be deleted once no products use it."
            onConfirm={() => act(() => adminCatalog.removeBrand(b.id), "Brand deleted")}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Brands" description="Logos, descriptions and visibility.">
        <Button className="h-10" onClick={() => setEditing({ name: "", slug: "", description: "", logo: "", active: true })}>
          <Plus /> New brand
        </Button>
      </PageHeader>
      <DataTable rows={brands} columns={columns} rowKey={(b) => b.id} searchText={(b) => b.name} searchPlaceholder="Search brands" />
      {editing && <BrandDialog brand={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
