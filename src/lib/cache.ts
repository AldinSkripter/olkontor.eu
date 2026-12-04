/** Kleiner Prozess-Cache (über globalThis geteilt, damit RSC- und Route-Layer dieselben Daten sehen). */
type Entry = { exp: number; val: unknown };
const g = globalThis as unknown as { __okCache?: Map<string, Entry> };
const store = (g.__okCache ??= new Map<string, Entry>());

export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.exp > Date.now()) return hit.val as T;
  const val = await fn();
  store.set(key, { exp: Date.now() + ttlMs, val });
  return val;
}

/** Entfernt alle Einträge, deren Schlüssel mit `prefix` beginnt (ohne Argument: alles). */
export function invalidate(prefix = '') {
  for (const k of store.keys()) if (k.startsWith(prefix)) store.delete(k);
}
