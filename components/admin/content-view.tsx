"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Field } from "@/components/shared/field";
import { ProductImage } from "@/components/shared/product-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAdminAction, useAdminProducts, useSiteContent } from "@/hooks/queries/use-admin";
import { adminCatalog, adminContent, type AdminProduct } from "@/services/api/admin";
import { BannerManager } from "./banner-manager";
import { type Column, DataTable } from "./data-table";
import { HomeSectionsManager } from "./home-sections-manager";
import { Load } from "./load";
import { ContactForm, SocialForm } from "./settings-forms";
import { PageHeader, Panel, Toggle } from "./ui-kit";
import type { SiteContent } from "@/types";

function Collections({ products }: { products: AdminProduct[] }) {
  const act = useAdminAction();
  const toggle = (p: AdminProduct, key: "featured" | "newArrival" | "bestSeller", label: string) => (
    <Switch checked={p[key]} onCheckedChange={(v) => act(() => adminCatalog.saveProduct({ [key]: v }, p.id), `${v ? "Added to" : "Removed from"} ${label}`)} aria-label={`${label}: ${p.name}`} />
  );
  const columns: Column<AdminProduct>[] = [
    {
      key: "name",
      header: "Product",
      sort: (p) => p.name,
      cell: (p) => (
        <div className="flex min-w-56 items-center gap-3">
          <span className="relative size-10 shrink-0 overflow-hidden rounded-lg border">
            <ProductImage src={p.images[0]} alt="" sizes="40px" />
          </span>
          <span className="max-w-80 truncate font-semibold">{p.name}</span>
        </div>
      ),
    },
    { key: "featured", header: "Featured", sort: (p) => Number(!p.featured), cell: (p) => toggle(p, "featured", "featured products") },
    { key: "new", header: "New arrival", sort: (p) => Number(!p.newArrival), cell: (p) => toggle(p, "newArrival", "new arrivals") },
    { key: "best", header: "Best seller", sort: (p) => Number(!p.bestSeller), cell: (p) => toggle(p, "bestSeller", "best sellers") },
  ];
  return (
    <DataTable
      rows={products.filter((p) => p.status === "active")}
      columns={columns}
      rowKey={(p) => p.id}
      searchText={(p) => `${p.name} ${p.sku}`}
      searchPlaceholder="Search products"
      toolbar={
        <p className="text-xs text-muted-foreground">
          {products.filter((p) => p.featured).length} featured · {products.filter((p) => p.newArrival).length} new · {products.filter((p) => p.bestSeller).length} best sellers
        </p>
      }
    />
  );
}

function Announcement({ content }: { content: Pick<SiteContent, "announcement"> }) {
  const act = useAdminAction();
  const [active, setActive] = useState(content.announcement.active);
  const [messages, setMessages] = useState(content.announcement.messages.join("\n"));
  return (
    <Panel title="Announcement bar" description="The thin strip above the header. Messages rotate.">
      <form
        className="max-w-xl space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          act(() => adminContent.saveContent({ announcement: { active, messages: messages.split("\n").map((m) => m.trim()).filter(Boolean) } }), "Announcement updated");
        }}
      >
        <Toggle label="Show announcement bar" checked={active} onChange={setActive} />
        <Field label="Messages" hint="One per line.">
          {(p) => <Textarea {...p} rows={5} value={messages} onChange={(e) => setMessages(e.target.value)} />}
        </Field>
        <Button type="submit">Save announcement</Button>
      </form>
    </Panel>
  );
}

function FooterEditor({ content }: { content: Pick<SiteContent, "footer"> }) {
  const act = useAdminAction();
  const [footer, setFooter] = useState(content.footer);
  const setColumn = (index: number, changes: Partial<(typeof footer.columns)[number]>) =>
    setFooter((f) => ({ ...f, columns: f.columns.map((c, i) => (i === index ? { ...c, ...changes } : c)) }));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const columns = footer.columns.map((c) => ({ ...c, links: c.links.filter((l) => l.label.trim() && l.href.trim()) }));
        act(async () => {
          if (columns.some((c) => c.links.some((l) => !l.href.startsWith("/") && !l.href.startsWith("https://")))) {
            throw new Error("Links must start with / or https://");
          }
          await adminContent.saveContent({ footer: { ...footer, columns } });
        }, "Footer updated");
      }}
    >
      <Panel title="Footer text">
        <div className="space-y-3">
          <Field label="About text">{(p) => <Textarea {...p} rows={3} value={footer.about} onChange={(e) => setFooter({ ...footer, about: e.target.value })} />}</Field>
          <Field label="Copyright line">{(p) => <Input {...p} value={footer.copyright} onChange={(e) => setFooter({ ...footer, copyright: e.target.value })} />}</Field>
        </div>
      </Panel>
      <div className="grid gap-4 xl:grid-cols-3">
        {footer.columns.map((column, ci) => (
          <Panel key={ci}>
            <Input aria-label={`Column ${ci + 1} title`} value={column.title} onChange={(e) => setColumn(ci, { title: e.target.value })} className="mb-3 font-bold" />
            <div className="space-y-2">
              {column.links.map((link, li) => {
                const update = (changes: Partial<typeof link>) => setColumn(ci, { links: column.links.map((l, i) => (i === li ? { ...l, ...changes } : l)) });
                return (
                  <div key={li} className="grid grid-cols-[1fr_1fr_2.25rem] gap-1.5">
                    <Input aria-label="Link label" placeholder="Label" value={link.label} onChange={(e) => update({ label: e.target.value })} />
                    <Input aria-label="Link address" placeholder="/page" value={link.href} onChange={(e) => update({ href: e.target.value })} />
                    <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${link.label || "link"}`} onClick={() => setColumn(ci, { links: column.links.filter((_, i) => i !== li) })}>
                      <Trash2 />
                    </Button>
                  </div>
                );
              })}
            </div>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setColumn(ci, { links: [...column.links, { label: "", href: "" }] })}>
              <Plus /> Add link
            </Button>
          </Panel>
        ))}
      </div>
      <Button type="submit">Save footer</Button>
    </form>
  );
}

const TABS = [
  ["hero", "Hero banners"],
  ["promo", "Promo banners"],
  ["collections", "Featured, new & best"],
  ["sections", "Homepage sections"],
  ["announcement", "Announcement"],
  ["footer", "Footer"],
  ["contact", "Contact & social"],
];

export function ContentAdmin() {
  const content = useSiteContent();
  const products = useAdminProducts();
  return (
    <>
      <PageHeader title="Website content" description="Everything here updates the storefront straight away." />
      <Tabs defaultValue="hero">
        <TabsList className="no-scrollbar mb-2 max-w-full justify-start overflow-x-auto">
          {TABS.map(([value, label]) => (
            <TabsTrigger key={value} value={value} className="px-3">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="hero">
          <BannerManager placement="hero" />
        </TabsContent>
        <TabsContent value="promo" className="space-y-4">
          <BannerManager placement="promo" />
          <BannerManager placement="wide" />
        </TabsContent>
        <TabsContent value="collections">
          <Load query={products}>{(data) => <Collections products={data} />}</Load>
        </TabsContent>
        <TabsContent value="sections">
          <HomeSectionsManager />
        </TabsContent>
        <TabsContent value="announcement">
          <Load query={content}>{(data) => <Announcement content={data} />}</Load>
        </TabsContent>
        <TabsContent value="footer">
          <Load query={content}>{(data) => <FooterEditor content={data} />}</Load>
        </TabsContent>
        <TabsContent value="contact" className="space-y-4">
          <ContactForm />
          <SocialForm />
        </TabsContent>
      </Tabs>
    </>
  );
}
