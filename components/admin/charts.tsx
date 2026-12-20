"use client";

import { Table2 } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

/** Single-series charts only: one hue, one axis, hover details and a table view. */

export interface Point {
  label: string;
  value: number;
}

type Formatter = (value: number) => string;

function niceMax(value: number) {
  if (value <= 0) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(value / 4)));
  const unit = [1, 2, 2.5, 5, 10].find((m) => m * step * 4 >= value) ?? 10;
  return unit * step * 4;
}

export function ChartCard({
  title,
  description,
  data,
  format,
  valueLabel,
  children,
  className,
}: {
  title: string;
  description?: string;
  data: Point[];
  format: Formatter;
  valueLabel: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [table, setTable] = useState(false);
  return (
    <section className={cn("flex min-w-0 flex-col rounded-2xl border bg-card p-5", className)}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-bold">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        <button
          type="button"
          onClick={() => setTable((t) => !t)}
          aria-pressed={table}
          className={cn("flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold", table && "bg-ink text-white")}
        >
          <Table2 className="size-3.5" /> Table
        </button>
      </header>
      {table ? (
        <div className="max-h-64 overflow-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-left text-xs">
              <tr>
                <th className="px-3 py-2">Period / group</th>
                <th className="px-3 py-2 text-right">{valueLabel}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={i} className="border-t">
                  <td className="px-3 py-1.5">{d.label}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{format(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  );
}

const Tooltip = ({ point, format, x }: { point: Point; format: Formatter; x: number }) => (
  <div
    className="pointer-events-none absolute top-0 z-10 rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lift"
    style={{ left: `${x}%`, transform: `translateX(-${x}%)` }}
  >
    <p className="text-white/60">{point.label}</p>
    <p className="font-bold tabular-nums">{format(point.value)}</p>
  </div>
);

function YAxis({ max, format }: { max: number; format: Formatter }) {
  return (
    <div className="flex h-52 flex-col justify-between text-right text-[11px] text-muted-foreground tabular-nums" aria-hidden>
      {[4, 3, 2, 1, 0].map((i) => (
        <span key={i} className="h-0 -translate-y-2 leading-4">
          {format((max / 4) * i)}
        </span>
      ))}
    </div>
  );
}

function Gridlines() {
  return (
    <div className="absolute inset-0 flex flex-col justify-between" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={cn("h-px", i === 4 ? "bg-input" : "bg-border/70")} />
      ))}
    </div>
  );
}

/** Thin the x labels so they never collide. */
const showLabel = (i: number, total: number) => {
  const every = Math.ceil(total / 6);
  return (total - 1 - i) % every === 0;
};

function XAxis({ data }: { data: Point[] }) {
  return (
    <div className="col-start-2 flex pt-2 text-[11px] text-muted-foreground" aria-hidden>
      {data.map((d, i) => (
        <span key={i} className="relative h-4 flex-1">
          {showLabel(i, data.length) && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{d.label}</span>}
        </span>
      ))}
    </div>
  );
}

export function AreaChart({ data, format, axisFormat = format, label }: { data: Point[]; format: Formatter; axisFormat?: Formatter; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const gradient = useId();
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  // Points sit at the centre of equal-width columns so they line up with labels.
  const x = (i: number) => ((i + 0.5) / data.length) * 100;
  const y = (v: number) => 100 - (v / max) * 100;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");

  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3 pt-2">
      <YAxis max={max} format={axisFormat} />
      <div
        className="relative h-52"
        role="img"
        aria-label={`${label}. Use the Table button for exact values.`}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setHover(Math.min(data.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * data.length))));
        }}
      >
        <Gridlines />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--chart-1)" stopOpacity="0.18" />
              <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {data.length > 1 && <path d={`${line} L${x(data.length - 1)},100 L${x(0)},100 Z`} fill={`url(#${gradient})`} />}
          <path d={line} fill="none" stroke="var(--chart-1)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        {hover !== null && data[hover] && (
          <>
            <span className="absolute inset-y-0 w-px bg-ink/25" style={{ left: `${x(hover)}%` }} />
            <span
              className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--chart-1)] ring-2 ring-white"
              style={{ left: `${x(hover)}%`, top: `${y(data[hover].value)}%` }}
            />
            <Tooltip point={data[hover]} format={format} x={x(hover)} />
          </>
        )}
      </div>
      <XAxis data={data} />
    </div>
  );
}

export function ColumnChart({ data, format, label }: { data: Point[]; format: Formatter; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3 pt-2">
      <YAxis max={max} format={format} />
      <div className="relative h-52" role="img" aria-label={`${label}. Use the Table button for exact values.`} onPointerLeave={() => setHover(null)}>
        <Gridlines />
        <div className="absolute inset-0 flex items-end">
          {data.map((d, i) => (
            <div key={i} className="flex h-full flex-1 items-end justify-center px-px" onPointerEnter={() => setHover(i)}>
              <span
                className={cn("w-full max-w-6 rounded-t-[4px] bg-[var(--chart-1)] transition-opacity", hover !== null && hover !== i && "opacity-45")}
                style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 3 : 0 }}
              />
            </div>
          ))}
        </div>
        {hover !== null && data[hover] && <Tooltip point={data[hover]} format={format} x={((hover + 0.5) / data.length) * 100} />}
      </div>
      <XAxis data={data} />
    </div>
  );
}

/** Ranked horizontal bars with every category named and valued in text. */
export function BarList({ data, format }: { data: Point[]; format: Formatter }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label} className="group" title={`${d.label}: ${format(d.value)}`}>
          <div className="flex justify-between gap-3 text-xs">
            <span className="truncate font-medium">{d.label}</span>
            <span className="shrink-0 font-bold tabular-nums">{format(d.value)}</span>
          </div>
          <div className="mt-1 h-2">
            <div className="h-full rounded-r-[4px] bg-[var(--chart-1)] transition-opacity group-hover:opacity-70" style={{ width: `${(d.value / max) * 100}%`, minWidth: d.value ? 3 : 0 }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
