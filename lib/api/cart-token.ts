/** The guest cart id the server returns in the Cart body / X-Cart-Token header. */

const CART_TOKEN_KEY = "zengadget.cartToken";

export function getCartToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CART_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setCartToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(CART_TOKEN_KEY, token);
    else window.localStorage.removeItem(CART_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function clearCartToken() {
  setCartToken(null);
}
