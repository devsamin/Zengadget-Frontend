"use client";

import { createContext, useCallback, useEffect, useRef, useState } from "react";

/** Long enough to be seen: a spinner that blinks for 50ms looks like a glitch, not feedback. */
const MIN_VISIBLE = 350;

/** True inside a <Form> whose submit handler is still running, so its submit button can show it. */
export const FormPendingContext = createContext(false);

/** Wraps an event handler: `pending` is true while the promise it returns is unsettled. */
export function usePending<A extends unknown[]>(handler: ((...args: A) => unknown) | undefined) {
  const [pending, setPending] = useState(false);
  const running = useRef(false);
  const start = (...args: A) => {
    if (running.current) return;
    const result = handler?.(...args);
    if (!(result instanceof Promise)) return;
    running.current = true;
    let shownAt = 0;
    // Work that ends at once, such as a form stopped by its own validation, never shows.
    const timer = window.setTimeout(() => {
      shownAt = Date.now();
      setPending(true);
    });
    const finish = () => {
      running.current = false;
      setPending(false);
    };
    void result.finally(() => {
      window.clearTimeout(timer);
      if (shownAt) window.setTimeout(finish, Math.max(0, MIN_VISIBLE - (Date.now() - shownAt)));
      else finish();
    });
  };
  return [pending, start] as const;
}

/** A flag that switches itself off again, for "Added" style confirmations. */
export function useBriefly(ms = 1800) {
  const [on, setOn] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const show = useCallback(() => {
    setOn(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOn(false), ms);
  }, [ms]);
  return [on, show] as const;
}
