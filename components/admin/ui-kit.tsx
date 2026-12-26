"use client";

import { ArrowDownRight, ArrowUpRight, ImagePlus, type LucideIcon, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ProductImage } from "@/components/shared/product-image";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { adminCatalog } from "@/services/api/admin";

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, description, action, children, className }: { title?: string; description?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-2xl border bg-card p-5", className)}>
      {title && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold">{title}</h2>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, icon: Icon, change, hint }: { label: string; value: string; icon: LucideIcon; change?: number | null; hint?: string }) {
  const up = (change ?? 0) >= 0;
  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand-ink">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">{value}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
        {typeof change === "number" && (
          <span className={cn("flex items-center font-bold", up ? "text-emerald-700" : "text-red-700")}>
            {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {Math.abs(change).toFixed(1)}%
          </span>
        )}
        {hint}
      </p>
    </div>
  );
}

export function SelectBox({
  value,
  onChange,
  options,
  className,
  ...props
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  id?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger {...props} className={cn("w-full", className)}>
        <SelectValue placeholder="Choose…" />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Toggle({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1.5">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

/** Number input that keeps an empty string while the user is typing. */
export function NumberInput({ value, onChange, ...props }: Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & { value: number | null; onChange: (value: number | null) => void }) {
  return <Input {...props} type="number" inputMode="numeric" min={0} value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? null : Math.max(0, Number(e.target.value)))} />;
}

async function uploadImage(file: File, kind: Parameters<typeof adminCatalog.upload>[1]) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error("Use a PNG, JPG or WebP image.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Images must be under 8 MB.");
  return adminCatalog.upload(file, kind);
}

export function ImageUploader({ images, onChange, kind, max = 6, label = "Images" }: { images: string[]; onChange: (images: string[]) => void; kind: Parameters<typeof adminCatalog.upload>[1]; max?: number; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const picked = [...files].slice(0, max === 1 ? 1 : max - images.length);
      if (!picked.length) throw new Error(`You can add up to ${max} images.`);
      const next = await Promise.all(picked.map((f) => uploadImage(f, kind)));
      onChange(max === 1 ? next : [...images, ...next]);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not upload that image."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-3">
        {images.map((src, i) => (
          <div key={`${i}-${src.slice(-24)}`} className="group relative size-24 overflow-hidden rounded-xl border bg-muted">
            <ProductImage src={src} alt={`Image ${i + 1}`} sizes="96px" />
            {max > 1 && i === 0 && <span className="absolute bottom-1 left-1 rounded bg-ink px-1.5 text-[10px] font-bold text-white">Cover</span>}
            <div className="absolute top-1 right-1 flex gap-1">
              {i > 0 && (
                <button type="button" onClick={() => onChange([src, ...images.filter((_, j) => j !== i)])} className="grid size-6 cursor-pointer place-items-center rounded-md bg-white shadow-card" aria-label={`Make image ${i + 1} the cover`}>
                  <Star className="size-3.5" />
                </button>
              )}
              <button type="button" onClick={() => onChange(images.filter((_, j) => j !== i))} className="grid size-6 cursor-pointer place-items-center rounded-md bg-white text-destructive shadow-card" aria-label={`Remove image ${i + 1}`}>
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        {(images.length < max || max === 1) && (
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              add(e.dataTransfer.files);
            }}
            className={cn("grid size-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed text-center text-xs text-muted-foreground transition hover:border-brand hover:bg-brand-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/40", dragging && "border-brand bg-brand-soft")}
          >
            <span>
              <ImagePlus className="mx-auto mb-1 size-5" />
              {busy ? "Uploading…" : max === 1 && images.length ? "Replace" : "Upload"}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple={max > 1}
              className="sr-only"
              onChange={(e) => {
                add(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
    </div>
  );
}
