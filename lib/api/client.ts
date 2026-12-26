import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "@/lib/auth/tokens";
import { getCartToken, setCartToken } from "./cart-token";
import { API_URL } from "./config";
import { ApiError, toApiError } from "./errors";


export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** JSON body; omit for GET/DELETE without a payload. */
  body?: unknown;
  /** Query string params; null/undefined values are dropped. */
  params?: Record<string, string | number | boolean | null | undefined>;
  /** Attach the bearer token even on otherwise-public endpoints. */
  auth?: boolean;
  /** Send/receive the guest X-Cart-Token header (cart & checkout calls). */
  cartToken?: boolean;
  /** FormData for multipart uploads; takes precedence over `body`. */
  form?: FormData;
  /** Extra request headers (e.g. Idempotency-Key on checkout). */
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Internal: prevents infinite refresh recursion. */
  _retried?: boolean;
}

function buildUrl(path: string, params?: RequestOptions["params"]): string {
  const url = new URL(API_URL + path);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== null && value !== undefined && value !== "") url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

// Single-flight refresh: concurrent 401s share one refresh request.
let refreshing: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  refreshing ??= (async () => {
    try {
      const res = await fetch(buildUrl("/auth/token/refresh/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) {
        clearTokens();
        return false;
      }
      const data = (await res.json()) as { access: string; refresh: string };
      setTokens({ access: data.access, refresh: data.refresh });
      return true;
    } catch {
      clearTokens();
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, params, auth, cartToken, form, headers: extraHeaders, signal, _retried } = options;

  const headers: Record<string, string> = { ...extraHeaders };
  if (!form) headers["Content-Type"] = "application/json";

  // The access token is lost on reload. Restore it before sending: endpoints that also serve
  // guests (the cart, checkout) would not answer 401 but treat the shopper as a guest.
  if (auth !== false && !getAccessToken() && getRefreshToken()) await refreshAccessToken();

  const token = getAccessToken();
  if (token && auth !== false) headers.Authorization = `Bearer ${token}`;

  if (cartToken) {
    const ct = getCartToken();
    if (ct) headers["X-Cart-Token"] = ct;
  }

  const response = await fetch(buildUrl(path, params), {
    method,
    headers,
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    signal,
  });

  // A guest cart call returns the (possibly newly created) token to persist.
  if (cartToken) {
    const returned = response.headers.get("X-Cart-Token");
    if (returned) setCartToken(returned);
  }

  // Expired access token → refresh once, then replay the original request.
  if (response.status === 401 && !_retried && auth !== false && getRefreshToken()) {
    const ok = await refreshAccessToken();
    if (ok) return apiRequest<T>(path, { ...options, _retried: true });
  }

  if (response.status === 204) return undefined as T;

  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) throw toApiError(response.status, payload);
  return payload as T;
}

export { ApiError };
