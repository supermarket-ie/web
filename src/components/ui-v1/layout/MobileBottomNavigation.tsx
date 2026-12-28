'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardList, House, LayoutGrid, ShoppingBasket } from 'lucide-react';
import { useBasket } from '../basket/BasketProvider';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';

const ITEMS = [
  { href: PREVIEW_BASE, label: 'Home', Icon: House, match: (p: string) => p === PREVIEW_BASE },
  { href: `${PREVIEW_BASE}/browse`, label: 'Browse', Icon: LayoutGrid, match: (p: string) => p.startsWith(`${PREVIEW_BASE}/browse`) },
  { href: `${PREVIEW_BASE}/lists`, label: 'My lists', Icon: ClipboardList, match: (p: string) => p.startsWith(`${PREVIEW_BASE}/lists`) },
  { href: `${PREVIEW_BASE}/basket`, label: 'Basket', Icon: ShoppingBasket, match: (p: string) => p.startsWith(`${PREVIEW_BASE}/basket`) },
];

/** Fixed bottom bar on small screens; respects the device safe area. Page content reserves its height. */
export function MobileBottomNavigation() {
  const pathname = usePathname();
  const { totals, ready } = useBasket();
  return <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-sm-border bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
    <ul className="mx-auto grid max-w-lg grid-cols-4">
      {ITEMS.map(({ href, label, Icon, match }) => {
        const active = match(pathname);
        const count = label === 'Basket' && ready ? totals.productCount : 0;
        return <li key={href}>
          <Link href={href} aria-current={active ? 'page' : undefined} className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-sm-action ${active ? 'text-sm-forest' : 'text-sm-muted'}`}>
            <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active ? 'bg-sm-mint' : ''}`}><Icon aria-hidden="true" className="size-5" /></span>
            {label}{count > 0 && <span className="sr-only">, {count} products</span>}
            {count > 0 && <span aria-hidden="true" className="absolute right-[22%] top-1 flex min-w-4.5 items-center justify-center rounded-full bg-sm-forest px-1 text-[10px] font-bold text-white">{count}</span>}
          </Link>
        </li>;
      })}
    </ul>
  </nav>;
}
