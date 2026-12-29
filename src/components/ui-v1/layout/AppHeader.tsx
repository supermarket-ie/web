import Link from 'next/link';
import { ClipboardList, UserRound } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { ProductSearch } from './ProductSearch';
import { BasketButton } from './BasketButton';
import { DEPARTMENTS } from '@/lib/ui-v1/departments';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';

const link = 'min-h-11 items-center gap-2 rounded-sm-button px-3 text-[15px] font-semibold text-sm-forest hover:bg-sm-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action';

export function AppHeader({ searchDefault = '' }: { searchDefault?: string }) {
  return <header className="sticky top-0 z-30 border-b border-sm-border bg-white">
    <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-2.5 sm:px-8 lg:gap-6 lg:px-12">
      <Link href={PREVIEW_BASE} aria-label="Supermarket.ie home" className="shrink-0 rounded-md focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-sm-action">
        <BrandLogo height={34} className="hidden sm:block" />
        <BrandLogo height={30} className="sm:hidden" />
      </Link>
      <div className="hidden flex-1 md:block md:max-w-xl lg:mx-auto"><ProductSearch defaultValue={searchDefault} /></div>
      <nav aria-label="Account" className="ml-auto flex items-center gap-1 sm:gap-2">
        <Link href={`${PREVIEW_BASE}/lists`} className={`${link} hidden md:inline-flex`}><ClipboardList aria-hidden="true" className="size-5" />My lists</Link>
        <Link href={`${PREVIEW_BASE}/dashboard`} className={`${link} hidden lg:inline-flex`}>Household</Link>
        <Link href={`${PREVIEW_BASE}/sign-in`} className={`${link} hidden sm:inline-flex`}><UserRound aria-hidden="true" className="size-5" />Sign in</Link>
        <span className="hidden md:inline-flex"><BasketButton /></span>
        <span className="md:hidden"><BasketButton compact /></span>
      </nav>
    </div>
    <div className="px-4 pb-3 sm:px-8 md:hidden"><ProductSearch defaultValue={searchDefault} id="site-search-mobile" compact /></div>
    <nav aria-label="Departments" className="hidden border-t border-sm-border md:block">
      <ul className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-8 lg:px-12">
        <li><Link href={`${PREVIEW_BASE}/browse`} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-sm-forest hover:underline underline-offset-4">All departments</Link></li>
        {DEPARTMENTS.slice(0, 8).map(d => <li key={d.slug}>
          <Link href={`${PREVIEW_BASE}/browse?department=${d.slug}`} className="inline-flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-medium text-sm-ink hover:text-sm-forest hover:underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-sm-action">{d.name}</Link>
        </li>)}
        <li className="ml-auto"><Link href={`/list/request`} className="inline-flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-semibold text-sm-action hover:underline underline-offset-4">Build a list from products</Link></li>
      </ul>
    </nav>
  </header>;
}
