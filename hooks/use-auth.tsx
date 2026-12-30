"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { clearCartToken } from "@/lib/api/cart-token";
import { clearChats } from "@/lib/chat-storage";
import type { AuthUser, LoginRequest } from "@/lib/api/types";
import { hasSession, onAuthChange } from "@/lib/auth/tokens";
import { cartApi } from "@/services/api/cart";
import { authApi } from "@/services/api/auth";
import { cartKeys, wishlistKeys } from "@/hooks/queries/keys";
import { ADMIN_KEY } from "@/hooks/queries/use-admin";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (input: LoginRequest) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const USER_QUERY_KEY = ["auth", "me"] as const;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  // The server cannot see the stored session, so auth counts as loading until hydration is
  // done; otherwise a signed-in page's first browser render would not match the server's.
  const hydrated = useHydrated();

  // Only fetch /users/me/ when a token exists; the query is the source of truth for `user`.
  const { data, isLoading: fetching } = useQuery({
    queryKey: USER_QUERY_KEY,
    queryFn: () => authApi.me(),
    enabled: hasSession(),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  // When tokens are cleared elsewhere (refresh failure, logout), drop the cached user and
  // the signed-in cart/wishlist, and forget the guest cart token so the next guest starts fresh.
  useEffect(
    () =>
      onAuthChange(() => {
        if (!hasSession()) {
          queryClient.setQueryData(USER_QUERY_KEY, null);
          clearCartToken();
          clearChats();
          queryClient.removeQueries({ queryKey: cartKeys.all });
          queryClient.removeQueries({ queryKey: wishlistKeys.all });
          queryClient.removeQueries({ queryKey: [ADMIN_KEY] });
        } else {
          queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
        }
      }),
    [queryClient],
  );

  const login = useCallback(
    async (input: LoginRequest) => {
      const { user } = await authApi.login(input);
      queryClient.setQueryData(USER_QUERY_KEY, user);
      // Move any guest cart into the account, then let the cart/wishlist queries reload.
      try {
        const merged = await cartApi.merge();
        queryClient.setQueryData(cartKeys.current(merged.area), merged);
      } catch {
        // A failed merge must not block sign-in; the account cart still loads on its own.
      }
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
      queryClient.invalidateQueries({ queryKey: wishlistKeys.all });
      return user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    queryClient.setQueryData(USER_QUERY_KEY, null);
  }, [queryClient]);

  const refreshUser = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
  }, [queryClient]);

  const user = data ?? null;
  const isLoading = !hydrated || fetching;

  return (
    <AuthContext.Provider
      value={{ user, isLoading, isAuthenticated: Boolean(user), login, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider.");
  return context;
}
