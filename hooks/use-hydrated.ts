"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** False during server render and hydration; true once browser data is available. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
