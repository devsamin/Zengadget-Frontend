"use client";

import { useQuery } from "@tanstack/react-query";
import { storefrontApi } from "@/services/api/storefront";
import { homeKeys } from "./keys";

export function useHomePage() {
  return useQuery({
    queryKey: homeKeys.page(),
    queryFn: () => storefrontApi.home(),
    staleTime: 5 * 60 * 1000,
  });
}

/** Full public settings: store settings + announcement + footer content. Rarely changes. */
export function usePublicSettings() {
  return useQuery({
    queryKey: homeKeys.settings(),
    queryFn: () => storefrontApi.publicSettings(),
    staleTime: 30 * 60 * 1000,
  });
}

/** Just the store settings (delivery charges, whatsapp, policies), from the shared query. */
export function useStoreSettings() {
  return useQuery({
    queryKey: homeKeys.settings(),
    queryFn: () => storefrontApi.publicSettings(),
    select: (data) => data.settings,
    staleTime: 30 * 60 * 1000,
  });
}
