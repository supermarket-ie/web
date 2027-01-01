'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ClipboardList, House, LayoutGrid, LogOut, ShoppingBasket, UserRound } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { ProductSearch } from '../layout/ProductSearch';
import { DepartmentNav } from '../layout/DepartmentNav';
import { clearSession, loadSession } from '@/lib/session';
import { SHOP_REVIEW_HREF, useShopDraftCount } from '@/lib/ui-v1/shop-draft-client';
/**
 * Production chrome for the consumer UI v1 pages (served at existing URLs). Account state comes from the existing
 * session (sm_session cookie + localStorage marker, same as AppShell): signed out shows the existing sign-in flow
 * (/list/request); signed in shows the existing saved lists (/list) and sign out. "Review my shop" opens the existing
 * shop builder with the products added from catalogue and homepage. No device basket or demonstration pages.
 */
type Account = { ready: boolean; signedIn: boolean; listHref: string };
function useAccount(): Account {
  const [account, setAccount] = useState<Account>({ ready: false, signedIn: false, listHref: '/list' });
  useEffect(() => {
    const read = () => { const s = loadSession(); setAccount({ ready: true, signedIn: !!s?.token, listHref: s?.token ? `/list?token=${encodeURIComponent(s.token)}` : '/list' }); };
    read();
    window.addEventListener('sm:session-ready', read);
    return () => window.removeEventListener('sm:session-ready', read);
  }, []);
  return account;
}
const link = 'inline-flex min-h-11 items-center gap-1.5 rounded-sm-button px-2.5 text-[15px] font-semibold text-sm-forest hover:bg-sm-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action';
const signOut = () => { clearSession(); window.location.href = '/'; };

function ShopDraftLink({ compact = false }: { compact?: boolean }) {
  const count = useShopDraftCount();
  if (!count) return null;
  return <a href={SHOP_REVIEW_HREF} className={compact ? 'flex size-11 items-center justify-center rounded-sm-button bg-sm-forest text-white' : 'inline-flex min-h-11 items-center gap-2 rounded-sm-button bg-sm-forest px-4 text-[15px] font-semibold text-white hover:bg-sm-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action'}
    data-testid="shop-draft-link">
    <ShoppingBasket aria-hidden="true" className="size-5" />{compact ? <span className="sr-only">Review my shop, {count} products</span> : <>Review my shop <span className="tabular-nums">({count})</span></>}</a>;
}

export function SiteHeader({ searchDefault = '' }: { searchDefault?: string }) {
  const account = useAccount();
  return <header className="sticky top-0 z-30 bg-white shadow-[0_1px_0_#E5E7EB]">
    <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-2 sm:px-8 lg:gap-8 lg:px-12">
      <Link href="/" aria-label="Supermarket.ie home" className="shrink-0 rounded-md focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-sm-action">
        <BrandLogo height={38} priority className="hidden sm:block" /><BrandLogo height={32} priority className="sm:hidden" />
      </Link>
      <div className="hidden flex-1 md:block md:max-w-[560px]"><ProductSearch base="" defaultValue={searchDefault} compact /></div>
      <nav aria-label="Account" className="ml-auto flex items-center gap-1">
        {account.ready && (account.signedIn
          ? <><Link href={account.listHref} className={`${link} hidden md:inline-flex`}><ClipboardList aria-hidden="true" className="size-5" />My lists</Link>
              <button type="button" onClick={signOut} className={`${link} hidden sm:inline-flex`}><LogOut aria-hidden="true" className="size-5" />Sign out</button></>
          : <Link href="/list/request" className={`${link} hidden sm:inline-flex`}><UserRound aria-hidden="true" className="size-5" />Sign in</Link>)}
        <span className="ml-1 hidden md:inline-flex"><ShopDraftLink /></span>
        <span className="md:hidden"><ShopDraftLink compact /></span>
      </nav>
    </div>
    <div className="px-4 pb-2.5 sm:px-8 md:hidden"><ProductSearch base="" defaultValue={searchDefault} id="site-search-mobile" compact /></div>
    <Suspense><DepartmentNav base="" /></Suspense>
  </header>;
}

function BottomNav() {
  const pathname = usePathname();
  const account = useAccount();
  const items = [
    { href: '/', label: 'Home', Icon: House, active: pathname === '/' },
    { href: '/browse', label: 'Browse', Icon: LayoutGrid, active: pathname.startsWith('/browse') },
    account.signedIn ? { href: account.listHref, label: 'My lists', Icon: ClipboardList, active: false } : { href: '/list/request', label: 'Sign in', Icon: UserRound, active: false },
  ];
  return <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-sm-border bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
    <ul className="mx-auto grid max-w-lg grid-cols-3">
      {items.map(({ href, label, Icon, active }) => <li key={label}>
        <Link href={href} aria-current={active ? 'page' : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-sm-action ${active ? 'text-sm-forest' : 'text-sm-muted'}`}>
          <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active ? 'bg-sm-mint' : ''}`}><Icon aria-hidden="true" className="size-5" /></span>{label}</Link></li>)}
    </ul>
  </nav>;
}

export function SiteChrome({ children }: { children: ReactNode }) {
  return <>
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-sm-forest focus:shadow-sm-card">Skip to content</a>
    <SiteHeader />
    <main id="main" className="pb-20 md:pb-0">{children}</main>
    <footer className="mt-12 bg-sm-forest pb-24 pt-10 text-white md:pb-10">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
        <BrandLogo variant="reversed" height={32} />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4 text-sm text-white/85 [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
          <Link href="/compare/supermarket-prices-ireland">Compare supermarket prices</Link><Link href="/deals">Deals</Link><Link href="/blog">Blog</Link>
          <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact-us">Contact</Link><Link href="/vendor">For vendors</Link>
        </nav>
      </div>
      <p className="mx-auto mt-6 max-w-[1440px] px-4 text-xs text-white/70 sm:px-8 lg:px-12">Prices may vary by store. Availability and final prices are confirmed by the retailer. Supermarket.ie does not sell groceries.</p>
    </footer>
    <BottomNav />
  </>;
}
