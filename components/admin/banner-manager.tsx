"use client";

import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Confirm } from "@/components/shared/confirm-button";
import { Field } from "@/components/shared/field";
import { ProductImage } from "@/components/shared/product-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAdminAction, useBanners } from "@/hooks/queries/use-admin";
import { adminMarketing } from "@/services/api/admin";
import type { Banner, BannerPlacement, BannerTheme } from "@/types";
import { Load } from "./load";
import { FormDialog } from "./taxonomy-views";
import { ImageUploader, Panel, SelectBox, Toggle } from "./ui-kit";

const PLACEMENTS: Record<BannerPlacement, { title: string; description: string }> = {
  hero: { title: "Homepage hero banners", description: "Rotating slides at the top of the homepage." },
  promo: { title: "Promotional banners", description: "Cards shown side by side; three works best." },
  wide: { title: "Wide banners", description: "Full-width feature between product rows." },
};

type Draft = Omit<Banner, "id"> & { id?: string };

function BannerDialog({ banner, onClose }: { banner: Draft; onClose: () => void }) {
  const act = useAdminAction();
  const [draft, setDraft] = useState(banner);
  const set = (changes: Partial<Draft>) => setDraft((d) => ({ ...d, ...changes }));
  return (
    <FormDialog
      title={banner.id ? "Edit banner" : "New banner"}
      onClose={onClose}
      onSubmit={async () => {
        if (!draft.image) return void toast.error("Add a banner image.");
        if (!draft.href.startsWith("/")) return void toast.error("The link must be a page on this store, starting with /.");
        if (await act(() => adminMarketing.saveBanner(draft), "Banner saved")) onClose();
      }}
    >
      <Field label="Headline">{(p) => <Input {...p} required value={draft.title} onChange={(e) => set({ title: e.target.value })} />}</Field>
      <Field label="Label above headline">{(p) => <Input {...p} value={draft.eyebrow} onChange={(e) => set({ eyebrow: e.target.value })} />}</Field>
      <Field label="Supporting text">{(p) => <Input {...p} value={draft.subtitle} onChange={(e) => set({ subtitle: e.target.value })} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Button text">{(p) => <Input {...p} required value={draft.ctaLabel} onChange={(e) => set({ ctaLabel: e.target.value })} />}</Field>
        <Field label="Button link">{(p) => <Input {...p} required value={draft.href} onChange={(e) => set({ href: e.target.value })} placeholder="/categories/audio" />}</Field>
      </div>
      {draft.placement !== "hero" && (
        <Field label="Colour theme">
          {(p) => (
            <SelectBox
              {...p}
              value={draft.theme}
              onChange={(v) => set({ theme: v as BannerTheme })}
              options={[
                { value: "dark", label: "Charcoal" },
                { value: "lime", label: "Lime" },
                { value: "light", label: "Light grey" },
              ]}
            />
          )}
        </Field>
      )}
      <ImageUploader kind="banners" label="Image" max={1} images={draft.image ? [draft.image] : []} onChange={(images) => set({ image: images[0] ?? "" })} />
      <Toggle label="Show on storefront" checked={draft.active} onChange={(active) => set({ active })} />
    </FormDialog>
  );
}

export function BannerManager({ placement }: { placement: BannerPlacement }) {
  return <Load query={useBanners()}>{(banners) => <Banners banners={banners} placement={placement} />}</Load>;
}

function Banners({ banners, placement }: { banners: Banner[]; placement: BannerPlacement }) {
  const act = useAdminAction();
  const [editing, setEditing] = useState<Draft | null>(null);
  const list = banners.filter((b) => b.placement === placement).sort((a, b) => a.order - b.order);
  const meta = PLACEMENTS[placement];

  const move = (index: number, dir: -1 | 1) => {
    const next = [...list];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    return act(() => Promise.all(next.map((b, i) => adminMarketing.saveBanner({ ...b, order: i + 1 }))));
  };

  return (
    <Panel
      title={meta.title}
      description={meta.description}
      action={
        <Button
          size="sm"
          onClick={() => setEditing({ placement, eyebrow: "", title: "", subtitle: "", ctaLabel: "Shop now", href: "/products", image: "", theme: "dark", active: true, order: list.length + 1 })}
        >
          <Plus /> Add banner
        </Button>
      }
    >
      <ul className="space-y-2">
        {list.map((b, i) => (
          <li key={b.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
            <span className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border">
              <ProductImage src={b.image} alt="" sizes="96px" />
            </span>
            <span className="min-w-40 flex-1">
              <span className="block truncate text-sm font-bold">{b.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {b.ctaLabel} → {b.href}
              </span>
            </span>
            <div className="flex items-center gap-1">
              <Switch checked={b.active} onCheckedChange={(active) => act(() => adminMarketing.saveBanner({ ...b, active }), active ? "Banner shown" : "Banner hidden")} aria-label={`Show ${b.title}`} />
              <Button variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                <ArrowUp />
              </Button>
              <Button variant="ghost" size="icon-sm" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                <ArrowDown />
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => setEditing(b)} aria-label={`Edit ${b.title}`}>
                <Pencil />
              </Button>
              <Confirm
                trigger={
                  <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Delete ${b.title}`}>
                    <Trash2 />
                  </Button>
                }
                title="Delete this banner?"
                description={b.title}
                onConfirm={() => act(() => adminMarketing.removeBanner(b.id), "Banner deleted")}
              />
            </div>
          </li>
        ))}
        {!list.length && <li className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No banners yet.</li>}
      </ul>
      {editing && <BannerDialog banner={editing} onClose={() => setEditing(null)} />}
    </Panel>
  );
}
