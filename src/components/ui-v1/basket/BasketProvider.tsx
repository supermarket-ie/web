'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { basketTotals, parseStored, upsert, type BasketItem } from '@/lib/ui-v1/basket-model';
import { formatCents } from '@/lib/ui-v1/money';

const KEY = 'smie_ui_v1_basket';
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
  const [items, setItems] = useState<BasketItem[]>([]);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const first = useRef(true);
  useEffect(() => {
    setItems(parseStored(localStorage.getItem(KEY)));
    setReady(true);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) setItems(parseStored(e.newValue)); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (first.current) { first.current = false; return; }
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, ready]);
  const totals = useMemo(() => basketTotals(items), [items]);
  const setQuantity = useCallback((item: Omit<BasketItem, 'quantity'>, quantity: number) => {
    setItems(current => {
      const next = upsert(current, { ...item, quantity });
      const t = basketTotals(next);
      setMessage(quantity === 0 ? `Removed ${item.name}.` : `${item.name}: quantity ${quantity}.` +
        ` Basket has ${t.productCount} ${t.productCount === 1 ? 'product' : 'products'}${t.subtotalCents !== null ? `, ${formatCents(t.subtotalCents)} confirmed` : ''}.`);
      return next;
    });
  }, []);
  const quantityOf = useCallback((productId: string, retailer: string) => items.find(i => i.productId === productId && i.retailer === retailer)?.quantity ?? 0, [items]);
  const clear = useCallback(() => { setItems([]); setMessage('Basket cleared.'); }, []);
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
