"use client";

import { Copy, Download, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Confirm } from "@/components/shared/confirm-button";
import { Field } from "@/components/shared/field";
import { Form } from "@/components/shared/form";
import { ProductImage } from "@/components/shared/product-image";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminAction, useAdminBrands, useAdminCategories, useAdminProducts, useCoupons, useDiscounts, useFlashSale, useSubscribers } from "@/hooks/queries/use-admin";
import type { BrandWithCount, CategoryWithCount } from "@/lib/api/catalog-types";
import { saveCsv } from "@/lib/csv";
import { run } from "@/lib/feedback";
import { formatDate, money } from "@/lib/format";
import { type AdminDiscount, type AdminFlashSale, type AdminProduct, adminMarketing, type CouponInput } from "@/services/api/admin";
import type { Coupon, DiscountRule, Subscriber } from "@/types";
import { BannerManager } from "./banner-manager";
import { type Column, DataTable } from "./data-table";
import { HomeSectionsManager } from "./home-sections-manager";
import { combine, Load } from "./load";
import { FormDialog } from "./taxonomy-views";
import { NumberInput, PageHeader, Panel, SelectBox, Toggle } from "./ui-kit";

type CouponDraft = CouponInput;

function CouponDialog({ coupon, onClose }: { coupon: CouponDraft; onClose: () => void }) {
  const act = useAdminAction();
  const [draft, setDraft] = useState(coupon);
  const set = (changes: Partial<CouponDraft>) => setDraft((d) => ({ ...d, ...changes }));
  return (
    <FormDialog
      title={coupon.id ? "Edit coupon" : "New coupon"}
      onClose={onClose}
      onSubmit={async () => {
        if (!/^[A-Z0-9]{3,20}$/.test(draft.code)) return void toast.error("Use 3–20 letters and numbers for the code.");
        if (!draft.value) return void toast.error("Enter the discount value.");
        if (draft.type === "percent" && draft.value > 90) return void toast.error("A percentage discount cannot exceed 90%.");
        if (await act(() => adminMarketing.saveCoupon(draft), "Coupon saved")) onClose();
      }}
    >
      <Field label="Code">{(p) => <Input {...p} required value={draft.code} onChange={(e) => set({ code: e.target.value.toUpperCase().replace(/\s/g, "") })} />}</Field>
      <Field label="Description">{(p) => <Input {...p} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type">
          {(p) => (
            <SelectBox
              {...p}
              value={draft.type}
              onChange={(v) => set({ type: v as Coupon["type"] })}
              options={[
                { value: "percent", label: "Percentage" },
                { value: "fixed", label: "Fixed amount" },
              ]}
            />
          )}
        </Field>
        <Field label={draft.type === "percent" ? "Percent off" : "Amount off (৳)"}>{(p) => <NumberInput {...p} value={draft.value || null} onChange={(v) => set({ value: v ?? 0 })} />}</Field>
        <Field label="Minimum spend (৳)">{(p) => <NumberInput {...p} value={draft.minSpend} onChange={(v) => set({ minSpend: v ?? 0 })} />}</Field>
        <Field label="Maximum discount (৳)" hint="0 means no cap.">
          {(p) => <NumberInput {...p} disabled={draft.type === "fixed"} value={draft.maxDiscount} onChange={(v) => set({ maxDiscount: v ?? 0 })} />}
        </Field>
        <Field label="Expires on">{(p) => <Input {...p} type="date" required value={draft.expiresAt} onChange={(e) => set({ expiresAt: e.target.value })} />}</Field>
      </div>
      <Toggle label="Active" checked={draft.active} onChange={(active) => set({ active })} />
    </FormDialog>
  );
}

function Coupons({ coupons }: { coupons: Coupon[] }) {
  const act = useAdminAction();
  const [editing, setEditing] = useState<CouponDraft | null>(null);
  const [now] = useState(() => Date.now());
  const state = (c: Coupon) => (new Date(`${c.expiresAt}T23:59:59+06:00`).getTime() < now ? "expired" : c.active ? "active" : "inactive");

  const columns: Column<Coupon>[] = [
    {
      key: "code",
      header: "Code",
      sort: (c) => c.code,
      cell: (c) => (
        <div className="min-w-40">
          <button
            type="button"
            className="flex cursor-pointer items-center gap-1.5 rounded-md bg-brand-soft px-2 py-0.5 font-mono text-sm font-bold"
            onClick={() => run(() => navigator.clipboard.writeText(c.code), `Copied ${c.code}`)}
          >
            {c.code} <Copy className="size-3" />
          </button>
          <span className="text-xs text-muted-foreground">{c.description}</span>
        </div>
      ),
    },
    { key: "value", header: "Discount", cell: (c) => (c.type === "percent" ? `${c.value}%` : money(c.value)) },
    { key: "min", header: "Min. spend", align: "right", sort: (c) => c.minSpend, cell: (c) => money(c.minSpend) },
    { key: "used", header: "Used", align: "right", sort: (c) => c.used, cell: (c) => c.used },
    { key: "expires", header: "Expires", sort: (c) => c.expiresAt, cell: (c) => <span className="whitespace-nowrap">{formatDate(c.expiresAt)}</span> },
    { key: "status", header: "Status", cell: (c) => <StatusBadge status={state(c)} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (c) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => setEditing(c)} aria-label={`Edit ${c.code}`}>
            <Pencil />
          </Button>
          <Confirm
            trigger={
              <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete ${c.code}`}>
                <Trash2 />
              </Button>
            }
            title={`Delete ${c.code}?`}
            description="Shoppers will no longer be able to use this code."
            onConfirm={() => act(() => adminMarketing.removeCoupon(c.id), "Coupon deleted")}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="mb-3 flex justify-end">
        <Button onClick={() => setEditing({ code: "", description: "", type: "percent", value: 0, minSpend: 0, maxDiscount: 0, expiresAt: new Date(now + 30 * 86_400_000).toISOString().slice(0, 10), active: true })}>
          <Plus /> New coupon
        </Button>
      </div>
      <DataTable rows={coupons} columns={columns} rowKey={(c) => c.id} searchText={(c) => `${c.code} ${c.description}`} searchPlaceholder="Search coupons" />
      {editing && <CouponDialog coupon={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function Discounts({ discounts, categories, brands }: { discounts: AdminDiscount[]; categories: CategoryWithCount[]; brands: BrandWithCount[] }) {
  const act = useAdminAction();
  const [draft, setDraft] = useState<{ name: string; scope: DiscountRule["scope"]; targetId: string; percent: number | null }>({ name: "", scope: "category", targetId: "", percent: 10 });
  const targets = draft.scope === "category" ? categories : brands;

  return (
    <div className="grid gap-4 xl:grid-cols-[22rem_1fr]">
      <Panel title="New discount" description="Applies to every product in a category or brand. The lowest price always wins.">
        <Form
          className="space-y-3"
          onSubmit={async () => {
            if (!draft.targetId) return void toast.error("Choose what the discount applies to.");
            if (!draft.percent || draft.percent > 90) return void toast.error("Enter a percentage between 1 and 90.");
            const name = draft.name.trim() || `${draft.percent}% off ${targets.find((t) => t.id === draft.targetId)?.name}`;
            if (await act(() => adminMarketing.saveDiscount({ ...draft, name, percent: draft.percent!, active: true }), "Discount is live")) setDraft({ ...draft, name: "", targetId: "" });
          }}
        >
          <Field label="Name (optional)">{(p) => <Input {...p} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />}</Field>
          <Field label="Applies to">
            {(p) => (
              <SelectBox
                {...p}
                value={draft.scope}
                onChange={(v) => setDraft({ ...draft, scope: v as DiscountRule["scope"], targetId: "" })}
                options={[
                  { value: "category", label: "A category" },
                  { value: "brand", label: "A brand" },
                ]}
              />
            )}
          </Field>
          <Field label={draft.scope === "category" ? "Category" : "Brand"}>
            {(p) => <SelectBox {...p} value={draft.targetId} onChange={(v) => setDraft({ ...draft, targetId: v })} options={targets.map((t) => ({ value: t.id, label: t.name }))} />}
          </Field>
          <Field label="Percent off">{(p) => <NumberInput {...p} value={draft.percent} onChange={(percent) => setDraft({ ...draft, percent })} />}</Field>
          <Button type="submit" className="w-full">
            Create discount
          </Button>
        </Form>
      </Panel>
      <Panel title="Discount rules">
        <ul className="space-y-2">
          {discounts.map((d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-xl border p-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{d.name}</span>
                <span className="text-xs text-muted-foreground">
                  {d.percent}% off · {d.targetName || "Removed"}
                </span>
              </span>
              <Switch checked={d.active} onCheckedChange={(active) => act(() => adminMarketing.saveDiscount({ ...d, active }), active ? "Discount on" : "Discount off")} aria-label={`Enable ${d.name}`} />
              <Confirm
                trigger={
                  <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete ${d.name}`}>
                    <Trash2 />
                  </Button>
                }
                title="Delete this discount?"
                description={d.name}
                onConfirm={() => act(() => adminMarketing.removeDiscount(d.id), "Discount deleted")}
              />
            </li>
          ))}
          {!discounts.length && <li className="text-sm text-muted-foreground">No discount rules yet.</li>}
        </ul>
      </Panel>
    </div>
  );
}

/** datetime-local wants local time without a zone. */
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

function FlashSaleEditor({ flashSale, products }: { flashSale: AdminFlashSale; products: AdminProduct[] }) {
  const act = useAdminAction();
  const [draft, setDraft] = useState(flashSale);
  const [adding, setAdding] = useState("");
  const set = (changes: Partial<AdminFlashSale>) => setDraft((d) => ({ ...d, ...changes }));
  const available = products.filter((p) => p.status === "active" && !draft.items.some((i) => i.productId === p.id));
  const dirty = JSON.stringify(draft) !== JSON.stringify(flashSale);

  const save = () =>
    act(async () => {
      if (draft.items.some((i) => !i.price || i.price >= i.regularPrice))
        throw new Error("Every deal price must be above zero and below the regular price.");
      setDraft(await adminMarketing.saveFlashSale(draft));
    }, "Flash sale saved");

  return (
    <div className="grid gap-4 xl:grid-cols-[22rem_1fr]">
      <Panel title="Campaign" className="self-start">
        <div className="space-y-3">
          <Toggle label="Flash sale running" checked={draft.active} onChange={(active) => set({ active })} />
          <Field label="Title">{(p) => <Input {...p} value={draft.title} onChange={(e) => set({ title: e.target.value })} />}</Field>
          <Field label="Subtitle">{(p) => <Input {...p} value={draft.subtitle} onChange={(e) => set({ subtitle: e.target.value })} />}</Field>
          <Field label="Ends at">
            {(p) => <Input {...p} type="datetime-local" value={toLocalInput(draft.endsAt)} onChange={(e) => e.target.value && set({ endsAt: new Date(e.target.value).toISOString() })} />}
          </Field>
          <Button className="w-full" onClick={save} disabled={!dirty}>
            {dirty ? "Save changes" : "Saved"}
          </Button>
        </div>
      </Panel>
      <Panel title={`Deal products (${draft.items.length})`}>
        <div className="mb-3 flex gap-2">
          <SelectBox aria-label="Product to add" value={adding} onChange={setAdding} className="min-w-0 flex-1" options={available.map((p) => ({ value: p.id, label: p.name }))} />
          <Button
            variant="outline"
            className="h-10"
            disabled={!adding}
            onClick={() => {
              const p = products.find((x) => x.id === adding);
              if (p) set({ items: [...draft.items, { productId: p.id, productName: p.name, regularPrice: p.regularPrice, price: Math.round(((p.salePrice ?? p.regularPrice) * 0.9) / 10) * 10 }] });
              setAdding("");
            }}
          >
            <Plus /> Add
          </Button>
        </div>
        <ul className="space-y-2">
          {draft.items.map((item) => {
            const p = products.find((x) => x.id === item.productId);
            return (
              <li key={item.productId} className="flex flex-wrap items-center gap-3 rounded-xl border p-2.5">
                <span className="relative size-11 shrink-0 overflow-hidden rounded-lg border">
                  <ProductImage src={p?.images[0] ?? ""} alt="" sizes="44px" />
                </span>
                <span className="min-w-40 flex-1">
                  <span className="block truncate text-sm font-semibold">{item.productName}</span>
                  <span className="text-xs text-muted-foreground">Regular {money(item.regularPrice)}</span>
                </span>
                <NumberInput
                  aria-label={`Deal price for ${item.productName}`}
                  className="w-28"
                  value={item.price || null}
                  onChange={(price) => set({ items: draft.items.map((i) => (i.productId === item.productId ? { ...i, price: price ?? 0 } : i)) })}
                />
                <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Remove ${item.productName}`} onClick={() => set({ items: draft.items.filter((i) => i.productId !== item.productId) })}>
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}

function Subscribers({ subscribers }: { subscribers: Subscriber[] }) {
  const act = useAdminAction();
  const columns: Column<Subscriber>[] = [
    { key: "email", header: "Email", sort: (s) => s.email, cell: (s) => <span className="font-semibold">{s.email}</span> },
    { key: "date", header: "Subscribed", sort: (s) => s.createdAt, cell: (s) => formatDate(s.createdAt) },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (s) => (
        <Confirm
          trigger={
            <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Remove ${s.email}`}>
              <Trash2 />
            </Button>
          }
          title="Remove subscriber?"
          description={s.email}
          confirmLabel="Remove"
          onConfirm={() => act(() => adminMarketing.removeSubscriber(s.id), "Subscriber removed")}
        />
      ),
    },
  ];
  return (
    <DataTable
      rows={subscribers}
      columns={columns}
      rowKey={(s) => s.id}
      searchText={(s) => s.email}
      searchPlaceholder="Search subscribers"
      toolbar={
        <Button variant="outline" className="h-10" onClick={() => run(async () => saveCsv("subscribers.csv", await adminMarketing.exportSubscribers()))}>
          <Download /> Export CSV
        </Button>
      }
    />
  );
}

const TABS = [
  ["coupons", "Coupons"],
  ["discounts", "Discounts"],
  ["flash", "Flash sale"],
  ["banners", "Banners"],
  ["sections", "Homepage sections"],
  ["subscribers", "Subscribers"],
];

export function PromotionsAdmin() {
  const coupons = useCoupons();
  const discounts = combine(useDiscounts(), useAdminCategories(), useAdminBrands());
  const flash = combine(useFlashSale(), useAdminProducts());
  const subscribers = useSubscribers();
  return (
    <>
      <PageHeader title="Promotions & marketing" description="Offers, campaigns and your mailing list." />
      <Tabs defaultValue="coupons">
        <TabsList className="no-scrollbar mb-2 max-w-full justify-start overflow-x-auto">
          {TABS.map(([value, label]) => (
            <TabsTrigger key={value} value={value} className="px-3">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="coupons">
          <Load query={coupons}>{(data) => <Coupons coupons={data} />}</Load>
        </TabsContent>
        <TabsContent value="discounts">
          <Load query={discounts}>{([rules, categories, brands]) => <Discounts discounts={rules} categories={categories} brands={brands} />}</Load>
        </TabsContent>
        <TabsContent value="flash">
          <Load query={flash}>{([sale, products]) => <FlashSaleEditor flashSale={sale} products={products} />}</Load>
        </TabsContent>
        <TabsContent value="banners" className="space-y-4">
          <BannerManager placement="promo" />
          <BannerManager placement="wide" />
          <BannerManager placement="hero" />
        </TabsContent>
        <TabsContent value="sections">
          <HomeSectionsManager />
        </TabsContent>
        <TabsContent value="subscribers">
          <Load query={subscribers}>{(data) => <Subscribers subscribers={data} />}</Load>
        </TabsContent>
      </Tabs>
    </>
  );
}
