import { apiRequest } from "@/lib/api/client";
import type { ApiBrand, ApiCategory, ApiProductCard } from "@/lib/api/catalog-types";
import type { SiteContent, StoreSettings } from "@/types";
import { mapBrand, mapCategory, mapProduct } from "./catalog";

/** PublicSettings response: { settings, announcement, footer } — the public slice of
 * store settings plus the announcement bar and footer content the chrome renders. */
export interface PublicSettings {
  /** Is the shopping assistant switched on? Missing while the API is older than this app. */
  assistant?: boolean;
  settings: StoreSettings;
  announcement: SiteContent["announcement"];
  footer: SiteContent["footer"];
}

export const storefrontApi = {
  publicSettings(): Promise<PublicSettings> {
    return apiRequest<PublicSettings>("/storefront/settings/", { auth: false });
  },

  async settings(): Promise<StoreSettings> {
    const data = await this.publicSettings();
    return data.settings;
  },

  home(): Promise<ApiHomePage> {
    return apiRequest<ApiHomePage>("/storefront/home/", { auth: false });
  },

  subscribe(email: string) {
    return apiRequest("/newsletter/subscribe/", { method: "POST", body: { email }, auth: false });
  },

  contact(message: { name: string; email: string; message: string }) {
    return apiRequest("/contact/", { method: "POST", body: message, auth: false });
  },
};

// --- Home page payload --------------------------------------------------------

export interface ApiHeroBanner {
  id: number;
  placement: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  href: string;
  image: string;
  theme: "dark" | "lime" | "light";
  active: boolean;
  order: number;
}

export interface ApiHomeReview {
  id: number;
  author: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  productName: string;
  productSlug: string;
}

/** A home section carries base fields plus a type-specific payload key. */
export interface ApiHomeSection {
  id: number;
  type: string;
  title: string;
  categoryId: number | null;
  active?: boolean;
  products?: ApiProductCard[];
  categories?: ApiCategory[];
  brands?: ApiBrand[];
  banners?: ApiHeroBanner[];
  reviews?: ApiHomeReview[];
  subtitle?: string;
  endsAt?: string;
}

export interface ApiHomePage {
  announcement: { active: boolean; messages: string[] };
  hero: ApiHeroBanner[];
  sections: ApiHomeSection[];
}

// Re-export the shared mappers so the home view can reuse them.
export { mapBrand, mapCategory, mapProduct };
