'use client';
import { ChevronDown } from 'lucide-react';
import { useId } from 'react';

export type RetailerOption = { id: string; name: string; available: boolean; note?: string };

/**
 * Supermarket CHAIN selector. Branch selection is deliberately not offered in the launch release: branch-level
 * coverage is not reliable enough. The `scope` slot is reserved so a branch control can be added beside the
 * chain later without changing callers; it is not rendered while BRANCH_SELECTION_ENABLED is false.
 */
export const BRANCH_SELECTION_ENABLED = false;

export function RetailerSelector({ value, options, onChange, label = 'Supermarket', compact = false, showStoreNote = true, fullWidth = false, widthClass = '' }:
  { value: string; options: RetailerOption[]; onChange?: (id: string) => void; label?: string; compact?: boolean; showStoreNote?: boolean; fullWidth?: boolean; widthClass?: string }) {
  const id = useId();
  return <div className={`min-w-0 max-w-full ${compact ? '' : 'space-y-1'}`}>
    <label htmlFor={id} className={compact ? 'sr-only' : 'block text-xs font-semibold text-sm-muted'}>{label}</label>
    <div className={`relative max-w-full ${fullWidth ? 'flex' : 'inline-flex'}`}>
      <select id={id} value={value} onChange={e => onChange?.(e.target.value)} disabled={!onChange}
        className={`min-h-11 max-w-full truncate appearance-none ${fullWidth ? 'w-full' : widthClass} rounded-sm-button border border-sm-border-strong bg-white py-2 pl-3 pr-9 text-[15px] font-semibold text-sm-forest hover:border-sm-forest focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-sm-action disabled:cursor-default disabled:opacity-100`}>
        {options.map(o => <option key={o.id} value={o.id} disabled={!o.available}>{o.name}{!o.available ? ` (${o.note ?? 'not available'})` : ''}</option>)}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-sm-forest" />
    </div>
    {showStoreNote && !compact && <p className="text-xs text-sm-muted">Prices may vary by store.</p>}
  </div>;
}
