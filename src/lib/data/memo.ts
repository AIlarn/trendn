// Small TTL memo - blueprint ch. 8.1. Keeps the database quiet without
// depending on a particular Next.js caching API.
import "server-only";

const store = new Map<string, { exp: number; v: unknown }>();

export async function memo<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.exp > Date.now()) return hit.v as T;
  const v = await fn();
  store.set(key, { exp: Date.now() + ttlMs, v });
  if (store.size > 500) store.delete(store.keys().next().value as string); // crude bound
  return v;
}

export function invalidateMemo(): void {
  store.clear();
}
