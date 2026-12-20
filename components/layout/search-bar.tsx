"use client";

import { ArrowUpRight, Search, TrendingUp, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { ProductImage } from "@/components/shared/product-image";
import { useDb, useStoreProducts } from "@/hooks/use-store";
import { searchScore } from "@/lib/catalog";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

const TRENDING = ["Sony headphones", "Power bank", "Smartwatch", "GaN charger", "Keyboard"];

export function SearchBar({ className }: { className?: string }) {
  const router = useRouter();
  const products = useStoreProducts();
  const { categories } = useDb();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const term = value.trim();

  const matches = useMemo(
    () =>
      term
        ? products
            .map((p) => ({ p, score: searchScore(p, term) }))
            .filter((m) => m.score > 0)
            .sort((a, b) => b.score - a.score || b.p.sold - a.p.sold)
            .slice(0, 5)
            .map((m) => m.p)
        : [],
    [products, term],
  );
  const categoryMatches = term
    ? categories.filter((c) => c.visible && c.name.toLowerCase().includes(term.toLowerCase())).slice(0, 3)
    : [];

  const go = (href: string) => {
    setOpen(false);
    setActive(-1);
    router.push(href);
  };

  return (
    <div
      className={cn("relative", className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (active >= 0 && matches[active]) go(`/products/${matches[active].slug}`);
          else go(term ? `/search?q=${encodeURIComponent(term)}` : "/products");
        }}
        className="flex h-11 items-center rounded-full border border-input bg-muted/60 pl-4 pr-1 transition focus-within:border-ring focus-within:bg-background focus-within:ring-3 focus-within:ring-ring/25"
      >
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const step = e.key === "ArrowDown" ? 1 : -1;
              setActive((i) => (matches.length ? (i + step + matches.length) % matches.length : -1));
            }
          }}
          placeholder="Search headphones, power banks, watches…"
          aria-label="Search products"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
        />
        {value && (
          <button type="button" onClick={() => setValue("")} className="cursor-pointer p-1.5 text-muted-foreground" aria-label="Clear search">
            <X className="size-4" />
          </button>
        )}
        <button type="submit" className="h-9 cursor-pointer rounded-full bg-brand px-4 text-sm font-bold text-ink transition hover:bg-brand-hover">
          Search
        </button>
      </form>

      {open && (
        <div id={listId} className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border bg-popover p-3 shadow-lift">
          {!term && (
            <div>
              <p className="flex items-center gap-1.5 px-2 pb-2 text-xs font-semibold text-muted-foreground">
                <TrendingUp className="size-3.5" /> Trending searches
              </p>
              <div className="flex flex-wrap gap-2 px-1">
                {TRENDING.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setValue(t);
                      go(`/search?q=${encodeURIComponent(t)}`);
                    }}
                    className="cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium hover:border-brand hover:bg-brand-soft"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}
          {term && !matches.length && !categoryMatches.length && (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">No matches for “{term}”. Try a brand or category.</p>
          )}
          {categoryMatches.map((c) => (
            <Link
              key={c.id}
              href={`/categories/${c.slug}`}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-muted"
            >
              <span>
                <span className="text-muted-foreground">Category · </span>
                <span className="font-semibold">{c.name}</span>
              </span>
              <ArrowUpRight className="size-4 text-muted-foreground" />
            </Link>
          ))}
          <ul role="listbox" aria-label="Product suggestions">
            {matches.map((p, i) => (
              <li key={p.id} role="option" aria-selected={i === active}>
                <Link
                  href={`/products/${p.slug}`}
                  onClick={() => setOpen(false)}
                  className={cn("flex items-center gap-3 rounded-xl p-2 hover:bg-muted", i === active && "bg-muted")}
                >
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-lg border">
                    <ProductImage src={p.images[0]} alt="" sizes="48px" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="text-xs text-muted-foreground">{p.categoryName}</span>
                  </span>
                  <span className="text-sm font-bold">{money(p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {term && matches.length > 0 && (
            <button
              type="button"
              onClick={() => go(`/search?q=${encodeURIComponent(term)}`)}
              className="mt-1 w-full cursor-pointer rounded-lg py-2 text-sm font-semibold text-brand-ink hover:bg-brand-soft"
            >
              See all results for “{term}”
            </button>
          )}
        </div>
      )}
    </div>
  );
}
