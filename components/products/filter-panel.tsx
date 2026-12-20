"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { categoryFamily } from "@/lib/catalog";
import { money } from "@/lib/format";
import type { Brand, Category, ProductQuery, ProductView } from "@/types";

interface Props {
  query: ProductQuery;
  onChange: (changes: Partial<ProductQuery>) => void;
  categories: Category[];
  brands: Brand[];
  /** Products in scope before filtering, used for counts and price bounds. */
  products: ProductView[];
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b pb-5 last:border-0">
      <legend className="mb-3 text-sm font-bold">{title}</legend>
      {children}
    </fieldset>
  );
}

function Option({ checked, onToggle, label, total, indent }: { checked: boolean; onToggle: () => void; label: string; total?: number; indent?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-center gap-2.5 py-1 text-sm ${indent ? "pl-6 text-muted-foreground" : ""}`}>
      <Checkbox checked={checked} onCheckedChange={onToggle} />
      <span className="flex-1">{label}</span>
      {total !== undefined && <span className="text-xs text-muted-foreground tabular-nums">{total}</span>}
    </label>
  );
}

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function FilterPanel({ query, onChange, categories, brands, products }: Props) {
  const ceiling = Math.max(1000, Math.ceil(Math.max(0, ...products.map((p) => p.price)) / 1000) * 1000);
  const low = query.minPrice ?? 0;
  const high = query.maxPrice ?? ceiling;

  const countIn = (categoryId: string) => {
    const family = new Set(categoryFamily(categories, categoryId));
    return products.filter((p) => family.has(p.categoryId)).length;
  };
  const roots = categories.filter((c) => c.visible && !c.parentId && countIn(c.id) > 0);
  const brandOptions = brands
    .map((b) => ({ ...b, total: products.filter((p) => p.brandId === b.id).length }))
    .filter((b) => b.total > 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-5">
      {roots.length > 0 && (
        <Group title="Category">
          <div className="max-h-72 overflow-y-auto pr-1">
            {roots.map((root) => {
              const children = categories.filter((c) => c.parentId === root.id && c.visible && countIn(c.id) > 0);
              const expanded = roots.length === 1 || query.categoryIds.some((id) => categoryFamily(categories, root.id).includes(id));
              return (
                <div key={root.id}>
                  <Option
                    label={root.name}
                    total={countIn(root.id)}
                    checked={query.categoryIds.includes(root.id)}
                    onToggle={() => onChange({ categoryIds: toggle(query.categoryIds, root.id) })}
                  />
                  {expanded &&
                    children.map((child) => (
                      <Option
                        key={child.id}
                        indent
                        label={child.name}
                        total={countIn(child.id)}
                        checked={query.categoryIds.includes(child.id)}
                        onToggle={() =>
                          // Picking a sub-category narrows the parent selection.
                          onChange({ categoryIds: toggle(query.categoryIds.filter((id) => id !== root.id), child.id) })
                        }
                      />
                    ))}
                </div>
              );
            })}
          </div>
        </Group>
      )}

      <Group title="Price range">
        <Slider
          min={0}
          max={ceiling}
          step={500}
          value={[low, high]}
          onValueChange={([min, max]) => onChange({ minPrice: min > 0 ? min : null, maxPrice: max < ceiling ? max : null })}
          aria-label="Price range"
          className="my-3"
        />
        <div className="flex items-center gap-2 text-xs">
          <label className="flex-1">
            <span className="text-muted-foreground">Min</span>
            <input
              type="number"
              min={0}
              value={query.minPrice ?? ""}
              placeholder="0"
              onChange={(e) => onChange({ minPrice: e.target.value ? Number(e.target.value) : null })}
              className="mt-1 h-9 w-full rounded-lg border border-input px-2 text-sm"
            />
          </label>
          <label className="flex-1">
            <span className="text-muted-foreground">Max</span>
            <input
              type="number"
              min={0}
              value={query.maxPrice ?? ""}
              placeholder={String(ceiling)}
              onChange={(e) => onChange({ maxPrice: e.target.value ? Number(e.target.value) : null })}
              className="mt-1 h-9 w-full rounded-lg border border-input px-2 text-sm"
            />
          </label>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {money(low)} – {money(high)}
        </p>
      </Group>

      {brandOptions.length > 1 && (
        <Group title="Brand">
          <div className="max-h-64 overflow-y-auto pr-1">
            {brandOptions.map((b) => (
              <Option
                key={b.id}
                label={b.name}
                total={b.total}
                checked={query.brandIds.includes(b.id)}
                onToggle={() => onChange({ brandIds: toggle(query.brandIds, b.id) })}
              />
            ))}
          </div>
        </Group>
      )}

      <Group title="Availability">
        <Option label="In stock only" checked={query.inStockOnly} onToggle={() => onChange({ inStockOnly: !query.inStockOnly })} />
        <Option label="On sale" checked={query.onSaleOnly} onToggle={() => onChange({ onSaleOnly: !query.onSaleOnly })} />
      </Group>
    </div>
  );
}
