/** Public reads for server-rendered metadata. Returns null if the API is unavailable. */
import { API_URL } from "./config";

export async function publicGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(API_URL + path, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
