import { useEffect, useState } from "react";

/**
 * Localstorage-backed state. Safe to call during SSR — reads happen inside
 * an effect so we don't touch `window` on the server.
 *
 * Deliberately not a general-purpose store: no serialization plugins, no
 * cross-tab sync. If we need that we'll reach for a real state library.
 */
export function useLocalStorage<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw != null) setValue(JSON.parse(raw) as T);
    } catch {
      // Corrupt payload; leave the initial value in place.
    }
    // Intentionally only run on mount for the given key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const write = (next: T) => {
    setValue(next);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Quota errors etc — non-fatal, we already updated in-memory state.
    }
  };

  return [value, write];
}
