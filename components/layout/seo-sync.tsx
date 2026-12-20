"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { seedSettings } from "@/data/content";
import { useDb, useHydrated } from "@/hooks/use-store";

/** Applies admin-edited SEO settings, which only exist in the browser in this demo. */
export function SeoSync() {
  const { settings } = useDb();
  const hydrated = useHydrated();
  const pathname = usePathname();

  useEffect(() => {
    if (!hydrated) return;
    const { seo } = settings;
    // Only override once the owner has changed something, so per-page titles keep working.
    if (seo.description !== seedSettings.seo.description) {
      document.querySelector('meta[name="description"]')?.setAttribute("content", seo.description);
    }
    if (pathname === "/") document.title = seo.title;
  }, [hydrated, settings, pathname]);

  return null;
}
