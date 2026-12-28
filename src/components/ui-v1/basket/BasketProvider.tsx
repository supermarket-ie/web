'use client';
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { basketTotals, parseStored, upsert, type BasketItem } from '@/lib/ui-v1/basket-model';
import { formatCents } from '@/lib/ui-v1/money';

const KEY = 'smie_ui_v1_basket';
const EMPTY: BasketItem[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; items: BasketItem[] } = { raw: null, items: EMPTY };

function read(): BasketItem[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) cache = { raw, items: parseStored(raw) };
  return cache.items;
}
function write(items: BasketItem[]) { localStorage.setItem(KEY, JSON.stringify(items)); listeners.forEach(l => l()); }
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) listener(); };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(listener); window.removeEventListener('storage', onStorage); };
}
const noop = () => () => {};

type Ctx = {
  items: BasketItem[]; ready: boolean;
  totals: ReturnType<typeof basketTotals>;
  setQuantity: (item: Omit<BasketItem, 'quantity'>, quantity: number) => void;
  quantityOf: (productId: string, retailer: string) => number;
  clear: () => void;
};
const BasketContext = createContext<Ctx | null>(null);

/** Preview basket kept in this browser only (localStorage), synced across tabs. Every change is announced. */
export function BasketProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const [message, setMessage] = useState('');
  const totals = useMemo(() => basketTotals(items), [items]);
  const setQuantity = useCallback((item: Omit<BasketItem, 'quantity'>, quantity: number) => {
    const next = upsert(read(), { ...item, quantity });
    write(next);
    const t = basketTotals(next);
    setMessage(quantity === 0 ? `Removed ${item.name}.` : `${item.name}: quantity ${quantity}.` +
      ` Basket has ${t.productCount} ${t.productCount === 1 ? 'product' : 'products'}${t.subtotalCents !== null ? `, ${formatCents(t.subtotalCents)} confirmed` : ''}.`);
  }, []);
  const quantityOf = useCallback((productId: string, retailer: string) => items.find(i => i.productId === productId && i.retailer === retailer)?.quantity ?? 0, [items]);
  const clear = useCallback(() => { write([]); setMessage('Basket cleared.'); }, []);
  return <BasketContext.Provider value={{ items, ready, totals, setQuantity, quantityOf, clear }}>
    {children}
    <div aria-live="polite" role="status" className="sr-only">{message}</div>
  </BasketContext.Provider>;
}

export function useBasket() {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error('useBasket must be used inside BasketProvider');
  return ctx;
}
