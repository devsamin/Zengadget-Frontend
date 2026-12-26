"use client";

import { useIsFetching } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useStoreSettings } from "@/hooks/queries/use-storefront";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

/* The artwork is decorative here, already optimised and tiny, so plain <img> tags are right. */
/* eslint-disable @next/next/no-img-element */

/** The animated "Z" with a progress line. A logo uploaded in admin settings replaces it. */
function BrandMark({ logo, wordmark }: { logo?: string; wordmark?: boolean }) {
  return (
    <div className="flex flex-col items-center" aria-hidden="true">
      {logo ? (
        <img src={logo} alt="" className="loader-breathe h-14 w-auto max-w-56 object-contain" />
      ) : (
        <>
          <span className={cn("relative block", wordmark ? "size-28" : "size-20")}>
            <img src="/brand/loader-orbit.png" alt="" className="loader-orbit absolute inset-0 size-full" />
            <img src="/brand/loader-z.png" alt="" className="loader-breathe absolute inset-0 size-full" />
          </span>
          {wordmark && <img src="/brand/loader-wordmark.png" alt="" className="mt-1 h-auto w-44" />}
        </>
      )}
      <span className="mt-6 block h-0.75 w-32 overflow-hidden rounded-full bg-border">
        <span className="loader-line block h-full w-2/5 rounded-full bg-brand" />
      </span>
    </div>
  );
}

/** Fills the content area while a page loads. Appears after a beat, so fast pages never flash it. */
export function PageLoader({ className }: { className?: string }) {
  const { data: settings } = useStoreSettings();
  return (
    <div role="status" aria-busy="true" className={cn("loader-delayed grid min-h-[65vh] w-full place-items-center py-10", className)}>
      <span className="sr-only">Loading…</span>
      <BrandMark logo={settings?.logo} />
    </div>
  );
}

/** Never hold the page back longer than this; slow sections show their own loader instead. */
const MAX_WAIT = 2500;
const FADE = 400;

/**
 * Opening screen for a full page load. It is in the server HTML, so it is the first thing
 * painted, and it leaves as soon as the page's own requests settle. If scripts never run,
 * CSS removes it (see .splash).
 */
export function SplashScreen({ logo }: { logo?: string }) {
  const hydrated = useHydrated();
  const fetching = useIsFetching();
  const [phase, setPhase] = useState<"shown" | "leaving" | "gone">("shown");

  useEffect(() => {
    // The short pause covers requests that start only after an earlier one has answered.
    if (!hydrated || fetching || phase !== "shown") return;
    const id = window.setTimeout(() => setPhase("leaving"), 80);
    return () => window.clearTimeout(id);
  }, [hydrated, fetching, phase]);

  useEffect(() => {
    const id = window.setTimeout(() => setPhase((p) => (p === "shown" ? "leaving" : p)), MAX_WAIT);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (phase !== "leaving") return;
    const id = window.setTimeout(() => setPhase("gone"), FADE);
    return () => window.clearTimeout(id);
  }, [phase]);

  if (phase === "gone") return null;
  return (
    <div role="status" className={cn("splash fixed inset-0 z-100 grid place-items-center bg-background", phase === "leaving" && "splash-leaving")}>
      <span className="sr-only">Loading…</span>
      <BrandMark logo={logo} wordmark />
    </div>
  );
}
