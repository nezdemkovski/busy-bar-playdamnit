type Storage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

const storage = (): Storage | null => {
  try {
    return (globalThis as unknown as { localStorage?: Storage }).localStorage ?? null;
  } catch {
    return null;
  }
};

export function load<T>(key: string): T | null {
  try {
    return JSON.parse(storage()?.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

export function keep(key: string, value: unknown): void {
  try {
    const store = storage();
    if (!store) return;
    const now = store.getItem(key);
    if (value === null || value === undefined) {
      if (now !== null) store.removeItem(key);
      return;
    }
    const text = JSON.stringify(value);
    if (text !== now) store.setItem(key, text);
  } catch {
    return;
  }
}

export function cached<T>(key: string, maxAgeMs: number, now = Date.now()): T | null {
  const entry = load<{ at: number; value: T }>(key);
  return entry && now - entry.at < maxAgeMs ? entry.value : null;
}

export function keepCached(
  key: string,
  value: unknown,
  now = Date.now(),
  refreshAfterMs = 10 * 60_000,
): void {
  const entry = load<{ at: number; value: unknown }>(key);
  if (
    entry &&
    now - entry.at < refreshAfterMs &&
    JSON.stringify(entry.value) === JSON.stringify(value)
  )
    return;
  keep(key, { at: now, value });
}
