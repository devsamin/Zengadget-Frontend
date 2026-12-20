"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Inbox, Search } from "lucide-react";
import { useState } from "react";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/states";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  /** Makes the column sortable. */
  sort?: (row: T) => string | number;
  align?: "right";
  className?: string;
}

/** Keeps row actions reachable on phones, where the other columns scroll sideways. */
const PINNED = "max-lg:sticky max-lg:right-0 max-lg:px-1 max-lg:shadow-[-8px_0_8px_-8px_rgb(0_0_0/0.15)]";

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  searchText,
  searchPlaceholder = "Search…",
  toolbar,
  pageSize = 10,
  emptyTitle = "Nothing here yet",
  initialSearch = "",
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  toolbar?: React.ReactNode;
  pageSize?: number;
  emptyTitle?: string;
  initialSearch?: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(1);

  const term = search.trim().toLowerCase();
  let result = term && searchText ? rows.filter((r) => searchText(r).toLowerCase().includes(term)) : rows;
  const column = columns.find((c) => c.key === sort?.key);
  if (sort && column?.sort) {
    const by = column.sort;
    result = [...result].sort((a, b) => {
      const x = by(a);
      const y = by(b);
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir;
    });
  }
  const pages = Math.max(1, Math.ceil(result.length / pageSize));
  const current = Math.min(page, pages);
  const visible = result.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div className="rounded-2xl border bg-card">
      {(searchText || toolbar) && (
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          {searchText && (
            <div className="relative min-w-0 flex-1 basis-52">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="pl-9"
              />
            </div>
          )}
          {toolbar}
        </div>
      )}
      {visible.length ? (
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60 hover:bg-muted/60">
              {columns.map((c) => {
                const active = sort?.key === c.key;
                const Icon = !active ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
                return (
                  <TableHead key={c.key} className={cn("px-4 text-xs font-bold", c.align === "right" && "text-right", c.key === "actions" && cn(PINNED, "max-lg:bg-muted"), c.className)} aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
                    {c.sort ? (
                      <button
                        type="button"
                        onClick={() => setSort({ key: c.key, dir: active && sort.dir === 1 ? -1 : 1 })}
                        className={cn("inline-flex cursor-pointer items-center gap-1", c.align === "right" && "flex-row-reverse")}
                      >
                        {c.header}
                        <Icon className={cn("size-3", !active && "opacity-40")} />
                      </button>
                    ) : (
                      c.header || <span className="sr-only">Actions</span>
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((c) => (
                  <TableCell key={c.key} className={cn("px-4 py-3", c.align === "right" && "text-right tabular-nums", c.key === "actions" && cn(PINNED, "max-lg:bg-card"), c.className)}>
                    {c.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState icon={Inbox} title={term ? "No matches" : emptyTitle} description={term ? "Try a different search." : undefined} className="m-3 border-0" />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
        <p className="text-xs text-muted-foreground">
          {result.length ? `${(current - 1) * pageSize + 1}–${Math.min(current * pageSize, result.length)} of ${result.length}` : "0 results"}
        </p>
        <Pagination page={current} pages={pages} onChange={setPage} />
      </div>
    </div>
  );
}
