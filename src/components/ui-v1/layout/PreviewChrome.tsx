import Link from 'next/link';
import type { ReactNode } from 'react';
import { AppHeader } from './AppHeader';
import { MobileBottomNavigation } from './MobileBottomNavigation';
import { BrandLogo } from '../brand/BrandLogo';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';

export function PreviewChrome({ children }: { children: ReactNode }) {
  return <>
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-sm-forest focus:shadow-sm-raised">Skip to content</a>
    <p className="bg-sm-deep px-4 py-1 text-center text-[11px] font-medium tracking-wide text-white/90">Design preview with sample data. Not the live service.</p>
    <AppHeader />
    <main id="main" className="pb-24 md:pb-0">{children}</main>
    <footer className="mt-12 bg-sm-forest pb-24 pt-10 text-white md:pb-10">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
        <BrandLogo variant="reversed" height={32} />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4 text-sm text-white/85 [&>a]:inline-flex [&>a]:min-h-11 [&>a]:min-w-11 [&>a]:items-center [&>a]:justify-center">
          <Link href={`${PREVIEW_BASE}/how-prices-work`} className="hover:underline">How prices are checked</Link>
          <Link href="/privacy" className="hover:underline">Privacy</Link><Link href="/terms" className="hover:underline">Terms</Link>
          <Link href="/contact-us" className="hover:underline">Contact</Link>
          <Link href="/list/request" className="hover:underline">Build a list from products</Link>
        </nav>
      </div>
      <p className="mx-auto mt-6 max-w-[1440px] px-4 text-xs text-white/75 sm:px-8 lg:px-12">Prices may vary by store. Availability and final prices are confirmed by the retailer. Supermarket.ie does not sell groceries.</p>
    </footer>
    <MobileBottomNavigation />
  </>;
}
