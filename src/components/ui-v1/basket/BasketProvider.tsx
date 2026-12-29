'use client';
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { basketTotals, decide as decideLine, lineKey, parseStored, replaceLine, serialise, upsert, type BasketItem } from '@/lib/ui-v1/basket-model';
import { formatCents } from '@/lib/ui-v1/money';

export const BASKET_KEY = 'smie_ui_v1_basket';
const BUDGET_KEY = 'smie_ui_v1_budget';
const EMPTY: BasketItem[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; items: BasketItem[]; recovered: boolean } = { raw: null, items: EMPTY, recovered: false };
let budgetCache: { raw: string | null; cents: number | null } = { raw: null, cents: null };

function read(): BasketItem[] {
  const raw = localStorage.getItem(BASKET_KEY);
  if (raw !== cache.raw) { const parsed = parseStored(raw); cache = { raw, items: parsed.items, recovered: parsed.recovered }; }
  return cache.items;
}
function readBudget(): number | null {
  const raw = localStorage.getItem(BUDGET_KEY);
  if (raw !== budgetCache.raw) { const n = Number(raw); budgetCache = { raw, cents: raw && Number.isInteger(n) && n > 0 && n <= 1_000_000 ? n : null }; }
  return budgetCache.cents;
}
const notify = () => listeners.forEach(l => l());
function write(items: BasketItem[]) {
  try { localStorage.setItem(BASKET_KEY, serialise(items)); } catch { /* storage full or blocked: keep in-memory state */ cache = { raw: cache.raw, items, recovered: false }; }
  notify();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => { if (e.key === BASKET_KEY || e.key === BUDGET_KEY) listener(); };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(listener); window.removeEventListener('storage', onStorage); };
}
const noop = () => () => {};
const recoveredSnapshot = () => { read(); return cache.recovered; };

type Item = Omit<BasketItem, 'quantity'>;
type Ctx = {
  items: BasketItem[]; ready: boolean; recovered: boolean; budgetCents: number | null;
  totals: ReturnType<typeof basketTotals>;
  setQuantity: (item: Item, quantity: number) => void;
  quantityOf: (productId: string, retailer: string) => number;
  decide: (key: string, decision: 'accept' | 'skip' | 'unskip') => void;
  replace: (key: string, next: Item) => void;
  load: (items: BasketItem[], label: string) => void;
  remove: (key: string) => void;
  undoRemove: () => void;
  lastRemoved: BasketItem | null;
  setBudget: (cents: number | null) => void;
  clear: () => void;
};
const BasketContext = createContext<Ctx | null>(null);

/** Preview basket kept in this browser only (localStorage, versioned), synced across tabs. Changes are announced. */
export function BasketProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const budgetCents = useSyncExternalStore(subscribe, readBudget, () => null);
  const recovered = useSyncExternalStore(subscribe, recoveredSnapshot, () => false);
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const [message, setMessage] = useState('');
  const [lastRemoved, setLastRemoved] = useState<BasketItem | null>(null);
  const totals = useMemo(() => basketTotals(items), [items]);
  const announce = useCallback((next: BasketItem[], prefix: string) => {
    const t = basketTotals(next);
    setMessage(`${prefix} Basket has ${t.productCount} ${t.productCount === 1 ? 'product' : 'products'}${t.subtotalCents !== null ? `, ${formatCents(t.subtotalCents)} confirmed` : ''}.`);
  }, []);
  const setQuantity = useCallback((item: Item, quantity: number) => {
    const current = read();
    const previous = current.find(i => lineKey(i) === lineKey(item));
    const next = upsert(current, { ...item, quantity });
    write(next);
    if (quantity === 0 && previous) setLastRemoved(previous);
    announce(next, quantity === 0 ? `Removed ${item.name}.` : `${item.name}: quantity ${quantity}.`);
  }, [announce]);
  const quantityOf = useCallback((productId: string, retailer: string) => items.find(i => i.productId === productId && i.retailer === retailer && i.status !== 'skipped')?.quantity ?? 0, [items]);
  const decide = useCallback((key: string, decision: 'accept' | 'skip' | 'unskip') => {
    const next = decideLine(read(), key, decision);
    write(next);
    const item = next.find(i => lineKey(i) === key);
    announce(next, `${item?.name ?? 'Product'} ${decision === 'accept' ? 'accepted' : decision === 'skip' ? 'skipped' : 'restored'}.`);
  }, [announce]);
  const replace = useCallback((key: string, nextItem: Item) => {
    const next = replaceLine(read(), key, { ...nextItem, quantity: 1 });
    write(next); announce(next, `Replaced with ${nextItem.name}.`);
  }, [announce]);
  const load = useCallback((loaded: BasketItem[], label: string) => { write(loaded); setLastRemoved(null); announce(loaded, `${label} loaded.`); }, [announce]);
  const remove = useCallback((key: string) => {
    const current = read();
    const item = current.find(i => lineKey(i) === key);
    const next = current.filter(i => lineKey(i) !== key);
    write(next); if (item) setLastRemoved(item); announce(next, `Removed ${item?.name ?? 'product'}.`);
  }, [announce]);
  const undoRemove = useCallback(() => {
    if (!lastRemoved) return;
    const next = [...read().filter(i => lineKey(i) !== lineKey(lastRemoved)), lastRemoved];
    write(next); announce(next, `Restored ${lastRemoved.name}.`); setLastRemoved(null);
  }, [announce, lastRemoved]);
  const setBudget = useCallback((cents: number | null) => {
    if (cents === null) localStorage.removeItem(BUDGET_KEY); else localStorage.setItem(BUDGET_KEY, String(cents));
    notify(); setMessage(cents === null ? 'Budget removed.' : `Budget set to ${formatCents(cents)}.`);
  }, []);
  const clear = useCallback(() => { write([]); setMessage('Basket cleared.'); }, []);
  return <BasketContext.Provider value={{ items, ready, recovered, budgetCents, totals, setQuantity, quantityOf, decide, replace, load, remove, undoRemove, lastRemoved, setBudget, clear }}>
    {children}
    <div aria-live="polite" role="status" className="sr-only">{message}</div>
  </BasketContext.Provider>;
}

export function useBasket() {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error('useBasket must be used inside BasketProvider');
  return ctx;
}
