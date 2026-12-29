'use client';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useHousehold } from '@/lib/ui-v1/stores';
import { useBasket } from '../basket/BasketProvider';
import { Button, ButtonLink } from '../Button';
import { RetailerSelector } from '../RetailerSelector';
import { WEEKLY_STORES, WEEKLY_STORE_NAMES } from '@/lib/weekly-shop';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';

/** Original illustration: a green reusable bag with produce, in front of soft hills. No brand marks. */
export function BagIllustration({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 360 260" className={className} aria-hidden="true" focusable="false">
    <rect width="360" height="260" rx="24" fill="#EAF8DF" />
    <path d="M0 170c50-30 110-34 170-14s130 16 190-16v120H0z" fill="#CFEBC0" />
    <path d="M0 196c70-22 140-20 210 0s110 14 150 0v64H0z" fill="#B5DDA2" />
    <path d="M26 178h20M58 172h12M300 160h20M276 168h10" stroke="#8FC57A" strokeWidth="3" strokeLinecap="round" />
    <circle cx="300" cy="58" r="22" fill="#FFF3C8" />
    <path d="M206 92c-6-22 6-44 24-52 6 18-2 40-24 52z" fill="#5CC022" /><path d="M214 90c18-12 40-10 52 2-16 10-36 10-52-2z" fill="#3E9E16" />
    <path d="M196 98l40-38" stroke="#7A4100" strokeWidth="3" />
    <circle cx="150" cy="96" r="18" fill="#E85D3A" /><path d="M150 78c2-6 6-9 11-10" stroke="#003D19" strokeWidth="3" strokeLinecap="round" />
    <path d="M168 104l26-34 8 6-26 34z" fill="#F08C2B" /><path d="M194 70c6-8 12-10 18-8M196 72c2-8 6-12 12-14" stroke="#3E9E16" strokeWidth="3" strokeLinecap="round" />
    <path d="M110 120c0-30 30-52 70-52s70 22 70 52" fill="none" stroke="#003D19" strokeWidth="12" strokeLinecap="round" />
    <path d="M96 108h168l-14 108c-1 8-8 14-16 14H126c-8 0-15-6-16-14z" fill="#005522" />
    <path d="M96 108h168l-3 22H99z" fill="#003D19" />
    <path d="M160 152h40v40h-40z" fill="none" stroke="#A3E635" strokeWidth="4" rx="6" />
    <path d="M170 172c6 8 14 8 20 0" stroke="#A3E635" strokeWidth="4" fill="none" strokeLinecap="round" />
  </svg>;
}

function Counter({ label, value, onChange, min = 0, max = 10 }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  const id = useId();
  return <div className="flex items-center justify-between gap-4 py-2">
    <span id={id} className="text-[15px] font-semibold">{label}</span>
    <div role="group" aria-labelledby={id} className="inline-flex h-12 items-center rounded-sm-button border border-sm-border-strong bg-white">
      <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="flex size-11 items-center justify-center text-sm-forest disabled:opacity-40"><Minus aria-hidden="true" className="size-4" /></button>
      <output aria-live="polite" className="min-w-8 text-center font-bold tabular-nums">{value}</output>
      <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="flex size-11 items-center justify-center text-sm-forest disabled:opacity-40"><Plus aria-hidden="true" className="size-4" /></button>
    </div>
  </div>;
}

function Chips({ legend, options, value, onChange, hint }: { legend: string; options: string[]; value: string[]; onChange: (v: string[]) => void; hint?: string }) {
  return <fieldset className="mt-6">
    <legend className="font-sm-display text-lg font-bold text-sm-forest">{legend}</legend>
    {hint && <p className="text-sm text-sm-muted">{hint}</p>}
    <div className="mt-2 flex flex-wrap gap-2">{options.map(o => { const on = value.includes(o); return <label key={o} className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-sm-action ${on ? 'border-sm-forest bg-sm-forest text-white' : 'border-sm-border-strong bg-white text-sm-ink hover:border-sm-forest'}`}>
      <input type="checkbox" className="sr-only" checked={on} onChange={() => onChange(on ? value.filter(x => x !== o) : [...value, o])} />{o}</label>; })}</div>
  </fieldset>;
}

/** Optional. Nothing here is required to get prices; everything stays on this device in the preview. */
export function Onboarding() {
  const [saved, setHousehold] = useHousehold();
  const basket = useBasket();
  const router = useRouter();
  const [adults, setAdults] = useState(saved?.adults ?? 2);
  const [children, setChildren] = useState(saved?.children ?? 0);
  const [budget, setBudget] = useState(saved?.budgetCents ? String(saved.budgetCents / 100) : '');
  const [supermarket, setSupermarket] = useState(saved?.supermarket ?? 'supervalu');
  const [food, setFood] = useState<string[]>(saved?.food ?? []);
  const [dietary, setDietary] = useState<string[]>(saved?.dietary ?? []);
  const [allergens, setAllergens] = useState<string[]>(saved?.allergens ?? []);
  const [error, setError] = useState('');
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const cents = budget.trim() ? Math.round(Number(budget) * 100) : null;
    if (cents !== null && (!Number.isFinite(cents) || cents <= 0 || cents > 100_000)) { setError('Enter a weekly budget between €1 and €1,000, or leave it empty.'); return; }
    setHousehold({ adults, children, budgetCents: cents, supermarket, food, dietary, allergens, savedAt: new Date().toISOString() });
    if (cents) basket.setBudget(cents);
    router.push(`${PREVIEW_BASE}/dashboard`);
  };
  return <div className="mx-auto grid max-w-[1200px] gap-8 px-4 pt-6 sm:px-8 lg:grid-cols-[1fr_440px] lg:px-12">
    <div className="order-2 lg:order-1">
      <h1 className="font-sm-display text-[36px] font-extrabold leading-tight tracking-[-0.03em] text-sm-forest sm:text-[52px]">Make it your shop.</h1>
      <p className="mt-2 text-lg text-sm-muted">Save time next week. Change these details anytime.</p>
      <form onSubmit={save} className="mt-6 rounded-sm-card border border-sm-border bg-white p-5 sm:p-6" noValidate>
        <Counter label="Adults" value={adults} onChange={setAdults} min={1} />
        <Counter label="Children" value={children} onChange={setChildren} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-[15px] font-semibold">Weekly budget (optional)
            <span className="mt-1 flex items-center rounded-sm-button border border-sm-border-strong bg-white px-3 focus-within:outline-3 focus-within:outline-sm-action"><span aria-hidden="true" className="text-sm-muted">€</span>
              <input value={budget} onChange={e => { setBudget(e.target.value); setError(''); }} inputMode="decimal" type="number" min="1" aria-invalid={!!error} aria-describedby={error ? 'budget-error' : undefined} className="h-12 w-full bg-transparent px-1 font-normal tabular-nums focus:outline-none" /></span></label>
          <RetailerSelector value={supermarket} onChange={setSupermarket} label="Preferred supermarket" options={WEEKLY_STORES.map(id => ({ id, name: WEEKLY_STORE_NAMES[id], available: true }))} />
        </div>
        {error && <p id="budget-error" role="alert" className="mt-2 text-sm font-semibold text-sm-error-ink">{error}</p>}
        <Chips legend="Food preferences" options={['Mostly Irish produce', 'Own brand is fine', 'Prefer organic', 'Quick meals', 'Lower sugar']} value={food} onChange={setFood} />
        <Chips legend="Dietary requirements" options={['Vegetarian', 'Vegan', 'Gluten free', 'Lactose free', 'Halal']} value={dietary} onChange={setDietary}
          hint="We only treat a product as suitable when the retailer confirms it. We never judge this from a product name." />
        <Chips legend="Allergens to avoid" options={['Peanuts', 'Tree nuts', 'Milk', 'Egg', 'Gluten', 'Soya', 'Fish', 'Shellfish', 'Sesame']} value={allergens} onChange={setAllergens}
          hint="Always check the packaging. Products without confirmed allergen information are flagged, not hidden." />
        <p className="mt-6 text-xs text-sm-muted">In this preview your details stay on this device. They are not sent anywhere.</p>
        <div className="mt-4 flex flex-wrap gap-3"><Button type="submit" size="lg">Save preferences</Button><ButtonLink href={PREVIEW_BASE} tone="ghost" size="lg">Skip for now</ButtonLink></div>
      </form>
    </div>
    <div className="order-1 lg:order-2 lg:pt-16"><BagIllustration className="w-full" /></div>
  </div>;
}
