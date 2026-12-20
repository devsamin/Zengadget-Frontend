/**
 * Persistence boundary. Everything the app reads or writes goes through a
 * StorageAdapter, so swapping localStorage for an HTTP API only touches the
 * service layer, never the UI.
 */
export interface StorageAdapter {
  read(key: string): unknown;
  write(key: string, value: unknown): void;
  remove(key: string): void;
}

export const localStorageAdapter: StorageAdapter = {
  read(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      throw new Error("Browser storage is full or blocked. Use smaller images, or reset the demo data in Settings.");
    }
  },
  remove(key) {
    window.localStorage.removeItem(key);
  },
};

export interface PersistentStore<T> {
  subscribe(listener: () => void): () => void;
  getSnapshot(): T;
  getServerSnapshot(): T;
  update(updater: (current: T) => T): void;
  reset(): void;
}

export function createPersistentStore<T>(
  key: string,
  initial: () => T,
  isValid: (value: unknown) => boolean,
  adapter: StorageAdapter = localStorageAdapter,
): PersistentStore<T> {
  let fallback: T | undefined;
  let state: T | undefined;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const getServerSnapshot = () => (fallback ??= initial());
  const getSnapshot = () => {
    if (state === undefined) {
      const saved = adapter.read(key);
      state = saved && isValid(saved) ? (saved as T) : getServerSnapshot();
    }
    return state;
  };

  return {
    getSnapshot,
    getServerSnapshot,
    subscribe(listener) {
      listeners.add(listener);
      // Keep several open tabs (for example admin and storefront) in step.
      const onStorage = (event: StorageEvent) => {
        if (event.key === key || event.key === null) {
          state = undefined;
          listener();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    update(updater) {
      const next = updater(getSnapshot());
      adapter.write(key, next); // throws before we commit, so memory and disk agree
      state = next;
      emit();
    },
    reset() {
      adapter.remove(key);
      state = getServerSnapshot();
      emit();
    },
  };
}
