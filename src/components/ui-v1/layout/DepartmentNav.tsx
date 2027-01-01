'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { DEPARTMENTS } from '@/lib/ui-v1/departments';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';

/** Desktop department row. Hidden on the catalogue listing, where the filter panel already lists departments. */
export function DepartmentNav({ base = PREVIEW_BASE }: { base?: string } = {}) {
  const pathname = usePathname();
  const params = useSearchParams();
  if (pathname === `${base}/browse`) return null;
  const current = params.get('department');
  const link = 'inline-flex min-h-11 items-center whitespace-nowrap px-2.5 text-[14px] font-medium text-sm-ink hover:text-sm-forest hover:underline underline-offset-4 focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-sm-action aria-[current=page]:font-semibold aria-[current=page]:text-sm-forest';
  return <nav aria-label="Departments" className="hidden border-t border-sm-border md:block">
    <ul className="mx-auto flex max-w-[1440px] items-center overflow-x-auto px-6 lg:px-10">
      <li><Link href={`${base}/browse`} className={`${link} font-semibold text-sm-forest`}>All departments</Link></li>
      {DEPARTMENTS.map(d => <li key={d.slug}><Link href={`${base}/browse?department=${d.slug}`} aria-current={current === d.slug ? 'page' : undefined} className={link}>{d.name}</Link></li>)}
    </ul>
  </nav>;
}
