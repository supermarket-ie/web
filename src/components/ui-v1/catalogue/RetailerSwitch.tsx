'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { RetailerSelector } from '../RetailerSelector';
import { WEEKLY_STORES, WEEKLY_STORE_NAMES } from '@/lib/weekly-shop';

/** Chain choice kept in the URL (?retailer=), so results are shareable and back/forward work. */
export function RetailerSwitch({ value, allowAny = true, fullWidth = false }: { value: string; allowAny?: boolean; fullWidth?: boolean }) {
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  const options = [...(allowAny ? [{ id: 'any', name: 'Any supermarket', available: true }] : []),
    ...WEEKLY_STORES.map(id => ({ id, name: WEEKLY_STORE_NAMES[id], available: true }))];
  return <RetailerSelector compact fullWidth={fullWidth} value={value} options={options} label="Supermarket" onChange={id => {
    const next = new URLSearchParams(params.toString());
    if (id === 'any') next.delete('retailer'); else next.set('retailer', id);
    next.delete('page'); // a filter change starts at the first page
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }} />;
}
