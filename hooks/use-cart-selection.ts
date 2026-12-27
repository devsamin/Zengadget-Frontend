"use client";

import { useMemo, useSyncExternalStore } from "react";

/**
 * Which cart lines the shopper has unticked to buy later. Lines are ticked unless listed here,
 * so anything newly added is ready to buy. Kept in this browser, by product and option rather
 * than cart line id, so the choice survives a reload and signing in.
 */
const KEY = "zengadget.cart.later";
const listeners = new Set<() => void>();
let memory = "[]";

interface Line {
  productId: string;
  variantId: string | null;
}

export const lineKey = (line: Line) => `${line.productId}:${line.variantId ?? ""}`;

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return memory;
  }
}

function parse(raw: string): Set<string> {
  try {
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

/** Tick (buy now) or untick (buy later) lines. */
export function setLinesSelected(lines: Line[], selected: boolean) {
  const later = parse(read());
  for (const line of lines) {
    if (selected) later.delete(lineKey(line));
    else later.add(lineKey(line));
  }
  memory = JSON.stringify([...later]);
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    // Storage disabled: the choice still holds until the page is closed.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // another tab
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useIsSelected() {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  return useMemo(() => {
    const later = parse(raw);
    return (line: Line) => !later.has(lineKey(line));
  }, [raw]);
}
