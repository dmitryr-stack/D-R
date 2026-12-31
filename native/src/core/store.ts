import { useCallback, useSyncExternalStore } from 'react';
import { kv } from './kv';

// Small persistent state. Every value is validated on read, so an old or damaged entry falls back to the default.
const cache = new Map<string, unknown>();
const listeners = new Map<string, Set<() => void>>();

function read<T>(key: string, initial: T, valid: (v: unknown) => boolean): T {
  if (cache.has(key)) return cache.get(key) as T;
  let value: T = initial;
  try {
    const raw = kv.get(key);
    const parsed: unknown = raw === null ? undefined : JSON.parse(raw);
    if (parsed !== undefined && valid(parsed)) value = parsed as T;
  } catch { /* unreadable entry: use the default */ }
  cache.set(key, value);
  return value;
}

export function useStored<T>(key: string, initial: T, valid: (v: unknown) => boolean) {
  const value = useSyncExternalStore(
    useCallback((fn: () => void) => {
      const set = listeners.get(key) ?? new Set();
      listeners.set(key, set.add(fn));
      return () => { set.delete(fn); };
    }, [key]),
    () => read(key, initial, valid),
    () => initial,
  );
  const update = useCallback((next: T) => {
    cache.set(key, next);
    try { kv.set(key, JSON.stringify(next)); } catch { /* storage full: the value stays for this session */ }
    listeners.get(key)?.forEach((fn) => fn());
  }, [key]);
  return [value, update] as const;
}

export const isInt = (min: number, max: number) => (v: unknown) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
export const oneOf = (...all: readonly string[]) => (v: unknown) => typeof v === 'string' && all.includes(v);
export const isStrings = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');
export const isRecord = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v);
