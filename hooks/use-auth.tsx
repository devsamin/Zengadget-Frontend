"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect } from "react";
import type { AuthUser, LoginRequest } from "@/lib/api/types";
import { hasSession, onAuthChange } from "@/lib/auth/tokens";
import { authApi } from "@/services/api/auth";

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

  // Only fetch /users/me/ when a token exists; the query is the source of truth for `user`.
  const { data, isLoading } = useQuery({
    queryKey: USER_QUERY_KEY,
    queryFn: () => authApi.me(),
    enabled: hasSession(),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  // When tokens are cleared elsewhere (refresh failure, logout), drop the cached user.
  useEffect(
    () =>
      onAuthChange(() => {
        if (!hasSession()) queryClient.setQueryData(USER_QUERY_KEY, null);
        else queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
      }),
    [queryClient],
  );

  const login = useCallback(
    async (input: LoginRequest) => {
      const { user } = await authApi.login(input);
      queryClient.setQueryData(USER_QUERY_KEY, user);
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
