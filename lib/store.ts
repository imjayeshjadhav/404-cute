/**
 * Tiny guarded wrapper around browser storage, plus a change event so React
 * can subscribe with useSyncExternalStore. Every call is safe when storage
 * is unavailable (private windows, blocked cookies): reads return null, writes
 * are skipped, and nothing throws.
 */
const EVENT = "chhotadakghar:change";

export function readKey(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function notify() {
  try {
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* no window: nothing to tell */
  }
}

export function writeKey(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: carry on without it */
  }
  notify();
}

export function removeKey(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
  notify();
}

export function subscribe(callback: () => void): () => void {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** True the first time it is called in this tab, false afterwards. Falls back to true when sessionStorage is blocked. */
export function firstInSession(key: string): boolean {
  try {
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "1");
    return true;
  } catch {
    return true;
  }
}
