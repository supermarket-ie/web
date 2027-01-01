import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { BrandLogo } from '@/components/ui-v1/brand/BrandLogo';
import { Button } from '@/components/ui-v1/Button';
import { PriceDisplay, PriceFreshness, UnitPrice } from '@/components/ui-v1/Price';
import { MatchStatus, MATCH_STATUS_KINDS } from '@/components/ui-v1/MatchStatus';
import { RetailerSelectorStatic } from '@/components/ui-v1/example/RetailerSelectorStatic';
import { EmptyState, ErrorState, LoadingState, Notice } from '@/components/ui-v1/States';
import { BudgetProgress } from '@/components/ui-v1/BudgetProgress';
import { ProductCard, type ProductCardView } from '@/components/ui-v1/catalogue/ProductCard';
import { CategoryIllustration, ILLUSTRATION_KINDS, ILLUSTRATION_LABELS } from '@/components/ui-v1/imagery/CategoryIllustration';
import { ProductImage } from '@/components/ui-v1/imagery/ProductImage';
import { ExampleBasket } from '@/components/ui-v1/example/ExampleBasket';
import { StepperDemo } from '@/components/ui-v1/showcase/StepperDemo';
import { EXAMPLE_FIXTURES } from '@/lib/ui-v1/example-basket';
import { isLocalHost, PREVIEW_BASE, requestTime } from '@/lib/ui-v1/preview-gate';

export const metadata = { title: 'Component showcase' };
const SWATCHES = [['Forest green', '#003D19', 'sm-forest'], ['Deep green', '#002D13', 'sm-deep'], ['Action green', '#005522', 'sm-action'], ['Fresh lime (dark surfaces only)', '#A3E635', 'sm-lime'],
  ['Pale mint', '#EAF8DF', 'sm-mint'], ['Warm ivory', '#FFF9EF', 'sm-ivory'], ['Charcoal', '#242424', 'sm-ink'], ['Secondary text', '#525252', 'sm-muted'], ['Border grey', '#E5E7EB', 'sm-border'],
  ['Warning', '#7A4100 on #FFF4D6', 'sm-warning'], ['Error', '#B42318 on #FEF3F2', 'sm-error'], ['Success', '#05603A on #ECFDF3', 'sm-success'], ['Info', '#1D4ED8 on #EFF6FF', 'sm-info']];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border-t border-sm-border py-8"><h2 className="font-sm-display text-2xl font-extrabold text-sm-forest">{title}</h2><div className="mt-4">{children}</div></section>;
}

export default async function Showcase() {
  // Local-only: never served on a shared preview host.
  if (!isLocalHost((await headers()).get('host'))) notFound();
  const now = requestTime();
  const observed = new Date(now - 6 * 3600_000).toISOString();
  const base: ProductCardView = { id: 'demo-milk', slug: 'fresh-whole-milk-2l', href: `${PREVIEW_BASE}/browse/fresh-whole-milk-2l`, name: 'Fresh Whole Milk 2L', brand: null, pack: '2 L', category: 'dairy',
    image: null, retailer: 'supervalu', retailerName: 'SuperValu', storeProductId: null, priceCents: 225, wasCents: null, promotion: null, unitPrice: { price: 1.125, per: 'l' }, observedAt: observed, stale: false, status: null };
  const cards: Array<[string, ProductCardView]> = [
    ['Illustration (level 3)', base],
    ['Fixture image (level 1)', { ...base, id: 'demo-a', image: { src: `${PREVIEW_BASE}/fixture-image/demo-a`, kind: 'verified', alt: 'Fixture image' } }],
    ['Representative (level 2)', { ...base, id: 'demo-b', image: { src: `${PREVIEW_BASE}/fixture-image/demo-b`, kind: 'representative' } }],
    ['Image failed to load', { ...base, id: 'demo-c', image: { src: `${PREVIEW_BASE}/fixture-image/missing-demo`, kind: 'verified' } }],
    ['Text-first (level 4)', { ...base, id: 'demo-d', name: 'Mixed Spice Seasoning Blend', pack: '45 g', category: null }],
    ['Promotion + verified', { ...base, id: 'demo-e', wasCents: 279, promotion: 'Was €2.79. Offer price', status: 'verified_exact' }],
    ['Missing price', { ...base, id: 'demo-f', priceCents: null, unitPrice: null, observedAt: null }],
    ['Stale price', { ...base, id: 'demo-g', stale: true, observedAt: new Date(now - 5 * 86400000).toISOString() }],
  ];
  return <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
    <h1 className="font-sm-display text-4xl font-extrabold text-sm-forest">Component showcase</h1>
    <p className="mt-2 text-sm-muted">Local only. Every component in its states. Add a product to see the selected state (quantity controls).</p>
    <Section title="Logo">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-sm-card bg-white p-6"><BrandLogo height={56} /></div>
        <div className="rounded-sm-card bg-sm-forest p-6"><BrandLogo variant="reversed" height={56} /></div>
        <div className="rounded-sm-card bg-white p-6"><BrandLogo variant="mono" height={56} /></div>
        <div className="flex flex-wrap items-end gap-6 rounded-sm-card bg-white p-6">{[16, 24, 32, 48, 64].map(s => <div key={s} className="text-center text-xs text-sm-muted"><BrandLogo symbol height={s} /><br />{s}px</div>)}</div>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-6">{['smie-app-dark', 'smie-app-mint'].map(f => <figure key={f} className="text-center text-xs text-sm-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- official app icon shown unchanged */}
        <img src={`/brand/${f}.svg`} alt="" width={96} height={96} /><figcaption className="mt-1">{f}.svg</figcaption></figure>)}</div>
      <p className="mt-3 text-sm text-sm-muted">Official files (Creative review 02, imported unchanged): /brand/smie-primary.svg, smie-reversed.svg, smie-mono.svg, smie-basket.svg, smie-app-dark.svg, smie-app-mint.svg.</p>
    </Section>
    <Section title="Colour tokens">
      <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">{SWATCHES.map(([n, v, t]) => <li key={t} className="rounded-xl border border-sm-border bg-white p-3 text-sm">
        <span className="mb-2 block h-12 rounded-lg ring-1 ring-black/5" style={{ background: v.split(' ')[0].startsWith('#') && !v.includes('on') ? v : v.split(' on ')[1] }} />
        <span className="font-semibold">{n}</span><br /><code className="text-xs text-sm-muted">{v} · {t}</code></li>)}</ul>
    </Section>
    <Section title="Typography">
      <p className="font-sm-display text-[56px] font-extrabold leading-none tracking-[-0.035em] text-sm-forest">Hero 56–72</p>
      <p className="mt-2 font-sm-display text-4xl font-extrabold text-sm-forest">Page heading 32–48</p>
      <p className="mt-2 font-sm-display text-2xl font-bold text-sm-forest">Section heading 24–32</p>
      <p className="mt-2 text-lg font-semibold">Product name 16–18 (Inter 600)</p><p className="mt-1 text-base">Body 16 (Inter 400)</p><p className="text-sm text-sm-muted">Supporting text 14</p>
      <p className="mt-2"><PriceDisplay cents={3280} size="xl" /></p>
    </Section>
    <Section title="Buttons">
      <div className="flex flex-wrap items-center gap-3"><Button>Primary</Button><Button tone="secondary">Secondary</Button><Button tone="ghost">Ghost</Button><Button tone="quiet">Quiet link</Button>
        <Button disabled>Disabled</Button><Button loading>Saving</Button><Button size="lg">Large primary</Button></div>
      <p className="mt-2 text-sm text-sm-muted">Hover and keyboard focus: use the mouse and Tab key. Minimum target 44 × 44 px.</p>
    </Section>
    <Section title="Prices, freshness, status">
      <div className="flex flex-wrap items-center gap-6"><PriceDisplay cents={225} /><PriceDisplay cents={199} was={249} /><PriceDisplay cents={null} /><UnitPrice unit={{ price: 1.13, per: 'l' }} />
        <PriceFreshness observedAt={observed} /><PriceFreshness observedAt={new Date(now - 5 * 86400000).toISOString()} stale /></div>
      <div className="mt-4 flex flex-wrap gap-2">{MATCH_STATUS_KINDS.map(k => <MatchStatus key={k} kind={k} />)}</div>
    </Section>
    <Section title="Inputs">
      <div className="flex flex-wrap items-center gap-6"><StepperDemo /><StepperDemo initial={20} /><StepperDemo disabled /><RetailerSelectorStatic value="supervalu" /></div>
      <p className="mt-2 text-sm text-sm-muted">No branch selector is offered. The chain selector reserves a slot for one later.</p>
    </Section>
    <Section title="Product cards">
      <ul className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 md:grid-cols-4">{cards.map(([label, c]) => <li key={c.id}><p className="mb-1 text-xs font-semibold text-sm-muted">{label}</p><ProductCard product={c} /></li>)}</ul>
      <p className="mt-2 text-sm text-sm-muted">Slow image: <a className="text-sm-action underline" href={`${PREVIEW_BASE}/browse?images=slow`}>catalogue with slow images</a>.</p>
    </Section>
    <Section title="Category illustrations">
      <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-10">{ILLUSTRATION_KINDS.map(k => <li key={k} className="text-center text-xs"><CategoryIllustration kind={k} className="w-full" /><span className="mt-1 block">{ILLUSTRATION_LABELS[k]}</span></li>)}</ul>
      <div className="mt-4 flex gap-3"><ProductImage name="Fresh Whole Milk 2L" category="dairy" size="thumb" /><ProductImage name="Spice blend" category={null} size="thumb" /></div>
    </Section>
    <Section title="States">
      <div className="grid gap-4 md:grid-cols-2">
        <EmptyState title="Your basket is empty">Add products from Browse or type a list on the home page.</EmptyState>
        <div className="space-y-3"><ErrorState title="Prices couldn’t be loaded">Please try again in a moment.</ErrorState><ErrorState offline title="You’re offline">Your list is saved on this device.</ErrorState>
          <Notice tone="warning">These prices were last refreshed 45 minutes ago and may be out of date.</Notice><Notice>Prices may vary by store.</Notice><Notice tone="success">List saved.</Notice></div>
        <LoadingState label="Loading products" />
        <div className="space-y-4 rounded-sm-card bg-white p-4"><BudgetProgress spentCents={3280} budgetCents={4500} /><BudgetProgress spentCents={5120} budgetCents={4500} /></div>
      </div>
    </Section>
    <Section title="Example basket views (fixtures A–D)">
      <div className="grid gap-6 lg:grid-cols-2">{(['A', 'B', 'C', 'D'] as const).map(id => { const v = EXAMPLE_FIXTURES[id](now); return <div key={id}><p className="mb-2 text-sm font-semibold">{v.label}</p><ExampleBasket view={v} visible={3} makeYoursHref={`${PREVIEW_BASE}/basket?example=${id}`} /></div>; })}</div>
    </Section>
  </div>;
}
