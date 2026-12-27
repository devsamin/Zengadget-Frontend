"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SECTION_LABELS } from "@/constants";
import { useAdminAction, useAdminCategories, useHomeSections } from "@/hooks/queries/use-admin";
import type { CategoryWithCount } from "@/lib/api/catalog-types";
import { uid } from "@/lib/format";
import { adminContent } from "@/services/api/admin";
import type { HomeSection } from "@/types";
import { combine, Load } from "./load";
import { Panel, SelectBox } from "./ui-kit";

export function HomeSectionsManager() {
  const query = combine(useHomeSections(), useAdminCategories());
  return <Load query={query}>{([sections, categories]) => <Sections sections={sections} categories={categories} />}</Load>;
}

function Sections({ sections, categories }: { sections: HomeSection[]; categories: CategoryWithCount[] }) {
  const act = useAdminAction();
  const [categoryId, setCategoryId] = useState("");
  // Each save sends the whole list, so wait for one to land before allowing the next.
  const [saving, setSaving] = useState(false);
  const save = async (next: HomeSection[], message?: string) => {
    setSaving(true);
    await act(() => adminContent.saveSections(next), message);
    setSaving(false);
  };
  const patch = (id: string, changes: Partial<HomeSection>, message?: string) =>
    save(sections.map((s) => (s.id === id ? { ...s, ...changes } : s)), message);

  const move = (index: number, dir: -1 | 1) => {
    const next = [...sections];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    return save(next);
  };

  const unused = categories.filter((c) => c.visible && !sections.some((s) => s.categoryId === c.id));

  return (
    <Panel title="Homepage sections" description="Turn sections on or off, rename them and change their order. The hero stays on top.">
      <fieldset disabled={saving}>
      <ol className="space-y-2">
        {sections.map((s, i) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-2.5">
            <Switch checked={s.active} disabled={saving} onCheckedChange={(active) => patch(s.id, { active }, active ? "Section shown" : "Section hidden")} aria-label={`Show ${s.title}`} />
            <Input
              key={s.title}
              defaultValue={s.title}
              onBlur={(e) => {
                const title = e.target.value.trim();
                if (title && title !== s.title) patch(s.id, { title }, "Heading updated");
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              aria-label={`Heading for ${SECTION_LABELS[s.type]}`}
              className="h-9 min-w-40 flex-1"
            />
            <span className="w-36 text-xs text-muted-foreground">
              {s.type === "category" ? categories.find((c) => c.id === s.categoryId)?.name : SECTION_LABELS[s.type]}
            </span>
            <div className="flex">
              <Button variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${s.title} up`}>
                <ArrowUp />
              </Button>
              <Button variant="ghost" size="icon-sm" disabled={i === sections.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${s.title} down`}>
                <ArrowDown />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive disabled:invisible"
                disabled={s.type !== "category"}
                onClick={() => save(sections.filter((x) => x.id !== s.id), "Section removed")}
                aria-label={`Remove ${s.title}`}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ol>
      </fieldset>
      <div className="mt-4 flex flex-wrap gap-2">
        <SelectBox aria-label="Category to add" value={categoryId} onChange={setCategoryId} className="w-64" options={unused.map((c) => ({ value: c.id, label: c.name }))} />
        <Button
          variant="outline"
          className="h-10"
          disabled={!categoryId || saving}
          onClick={async () => {
            const category = categories.find((c) => c.id === categoryId);
            if (!category) return;
            await save([...sections, { id: uid("hs"), type: "category", title: category.name, categoryId, active: true }], "Section added");
            setCategoryId("");
          }}
        >
          <Plus /> Add category row
        </Button>
      </div>
    </Panel>
  );
}
