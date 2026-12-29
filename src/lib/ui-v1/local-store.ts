'use client';
import { useCallback, useSyncExternalStore } from 'react';

/** A small typed localStorage value shared across components and tabs. Corrupt data reads as the fallback. */
export function createLocalStore<T>(key: string, parse: (raw: unknown) => T | null, fallback: T) {
  const listeners = new Set<() => void>();
  let cache: { raw: string | null; value: T } = { raw: null, value: fallback };
  const read = () => {
    const raw = localStorage.getItem(key);
    if (raw !== cache.raw) { let value = fallback; try { value = raw ? parse(JSON.parse(raw)) ?? fallback : fallback; } catch { value = fallback; } cache = { raw, value }; }
    return cache.value;
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => { if (e.key === key) l(); };
    window.addEventListener('storage', onStorage);
    return () => { listeners.delete(l); window.removeEventListener('storage', onStorage); };
  };
  const write = (value: T) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } listeners.forEach(l => l()); };
  return function useStore(): [T, (next: T | ((current: T) => T)) => void] {
    const value = useSyncExternalStore(subscribe, read, () => fallback);
    const set = useCallback((next: T | ((current: T) => T)) => write(typeof next === 'function' ? (next as (c: T) => T)(read()) : next), []);
    return [value, set];
  };
}
