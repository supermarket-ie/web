import Link from 'next/link';
import { Suspense } from 'react';
import { ClipboardList, UserRound } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { ProductSearch } from './ProductSearch';
import { BasketButton } from './BasketButton';
import { DepartmentNav } from './DepartmentNav';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';

const link = 'min-h-11 items-center gap-1.5 rounded-sm-button px-2.5 text-[15px] font-semibold text-sm-forest hover:bg-sm-mint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action';

export function AppHeader({ searchDefault = '' }: { searchDefault?: string }) {
  return <header className="sticky top-0 z-30 bg-white shadow-[0_1px_0_#E5E7EB]">
    <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-2 sm:px-8 lg:gap-8 lg:px-12">
      <Link href={PREVIEW_BASE} aria-label="Supermarket.ie home" className="shrink-0 rounded-md focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-sm-action">
        <BrandLogo height={38} priority className="hidden sm:block" />
        <BrandLogo height={32} priority className="sm:hidden" />
      </Link>
      <div className="hidden flex-1 md:block md:max-w-[560px]"><ProductSearch defaultValue={searchDefault} compact /></div>
      <nav aria-label="Account" className="ml-auto flex items-center gap-1">
        <Link href={`${PREVIEW_BASE}/lists`} className={`${link} hidden md:inline-flex`}><ClipboardList aria-hidden="true" className="size-5" />My lists</Link>
        <Link href={`${PREVIEW_BASE}/sign-in`} className={`${link} hidden sm:inline-flex`}><UserRound aria-hidden="true" className="size-5" />Sign in</Link>
        <span className="ml-1 hidden md:inline-flex"><BasketButton /></span>
        <span className="md:hidden"><BasketButton compact /></span>
      </nav>
    </div>
    <div className="px-4 pb-2.5 sm:px-8 md:hidden"><ProductSearch defaultValue={searchDefault} id="site-search-mobile" compact /></div>
    <Suspense><DepartmentNav /></Suspense>
  </header>;
}
