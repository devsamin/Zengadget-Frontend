/**
 * JWT storage. The access token lives in memory only (cleared on reload, so it never
 * sits in storage where XSS could read it); the refresh token is persisted so the
 * session survives a reload. The backend rotates refresh tokens, so we always store
 * the newest one the server hands back.
 */

const REFRESH_KEY = "zengadget.refresh";

let accessToken: string | null = null;

/** Listeners notified when the signed-in state changes (login / logout / refresh failure). */
const listeners = new Set<() => void>();

export function onAuthChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  for (const listener of listeners) listener();
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

/** Store a fresh token pair after login or refresh. */
export function setTokens(tokens: { access: string; refresh: string }) {
  accessToken = tokens.access;
  try {
    window.localStorage.setItem(REFRESH_KEY, tokens.refresh);
  } catch {
    // Private mode / storage disabled: the in-memory access token still works for this session.
  }
  notify();
}

/** Only the access token changed (shouldn't usually happen alone, but keep it coherent). */
export function setAccessToken(token: string) {
  accessToken = token;
  notify();
}

export function clearTokens() {
  accessToken = null;
  try {
    window.localStorage.removeItem(REFRESH_KEY);
  } catch {
    // ignore
  }
  notify();
}

export function hasSession(): boolean {
  return Boolean(accessToken || getRefreshToken());
}
