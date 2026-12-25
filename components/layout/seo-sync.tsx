"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useStoreSettings } from "@/hooks/queries/use-storefront";

/** Applies the store's live SEO settings over the static metadata baked into the layout,
 * so an owner's changes in admin show without a rebuild. */
export function SeoSync() {
  const { data: settings } = useStoreSettings();
  const pathname = usePathname();

  useEffect(() => {
    if (!settings) return;
    const { seo } = settings;
    document.querySelector('meta[name="description"]')?.setAttribute("content", seo.description);
    if (pathname === "/") document.title = seo.title;
  }, [settings, pathname]);

  return null;
}
