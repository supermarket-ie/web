'use client';
import Link from 'next/link';
import { ShoppingBasket } from 'lucide-react';
import { useBasket } from '../basket/BasketProvider';
import { formatCents } from '@/lib/ui-v1/money';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';

export function BasketButton({ compact = false }: { compact?: boolean }) {
  const { totals, ready } = useBasket();
  const amount = ready && totals.subtotalCents !== null ? formatCents(totals.subtotalCents) : null;
  const label = `Basket, ${totals.productCount} ${totals.productCount === 1 ? 'product' : 'products'}${amount ? `, ${amount} confirmed` : ''}`;
  return <Link href={`${PREVIEW_BASE}/basket`} aria-label={label}
    className={`relative inline-flex min-h-11 items-center gap-2 rounded-sm-button bg-sm-forest font-semibold text-white hover:bg-sm-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action ${compact ? 'min-w-11 justify-center px-3' : 'px-4'}`}>
    <ShoppingBasket aria-hidden="true" className="size-5" />
    {!compact && <span className="tabular-nums">Basket{amount ? ` ${amount}` : ''}</span>}
    {ready && totals.productCount > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex min-w-5 items-center justify-center rounded-full bg-sm-lime px-1 text-[11px] font-bold text-sm-deep">{totals.productCount}</span>}
  </Link>;
}
