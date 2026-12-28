'use client';
import { Minus, Plus, Trash2 } from 'lucide-react';

/** 44 px targets; at the minimum, the decrease button becomes "Remove" when `onRemove` is given. */
export function QuantityStepper({ value, onChange, onRemove, min = 1, max = 20, label, disabled = false, size = 'md' }:
  { value: number; onChange: (next: number) => void; onRemove?: () => void; min?: number; max?: number; label: string; disabled?: boolean; size?: 'sm' | 'md' }) {
  const btn = 'flex size-11 items-center justify-center rounded-[10px] text-sm-forest hover:bg-sm-mint focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-sm-action disabled:opacity-40 disabled:hover:bg-transparent';
  const removing = value <= min && !!onRemove;
  return <div role="group" aria-label={`Quantity for ${label}`} className={`inline-flex items-center rounded-sm-button border border-sm-border-strong bg-white ${size === 'sm' ? 'h-11' : 'h-12'}`}>
    <button type="button" className={btn} disabled={disabled || (!removing && value <= min)} onClick={() => removing ? onRemove!() : onChange(value - 1)}
      aria-label={removing ? `Remove ${label}` : `Decrease quantity of ${label}`}>
      {removing ? <Trash2 aria-hidden="true" className="size-4" /> : <Minus aria-hidden="true" className="size-4" />}
    </button>
    <output aria-live="polite" className="min-w-8 text-center text-base font-bold tabular-nums">{value}</output>
    <button type="button" className={btn} disabled={disabled || value >= max} onClick={() => onChange(value + 1)} aria-label={`Increase quantity of ${label}`}>
      <Plus aria-hidden="true" className="size-4" />
    </button>
  </div>;
}
