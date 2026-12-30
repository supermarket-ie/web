import { ProductCard, type ProductCardView } from '@/components/ui-v1/catalogue/ProductCard';
import { ProductImage } from '@/components/ui-v1/imagery/ProductImage';
import { cardView, getPreviewCatalogue } from '@/lib/ui-v1/catalogue-view';
import { PREVIEW_BASE, requestTime } from '@/lib/ui-v1/preview-gate';
import manifest from '@/lib/illustrations/manifest.json';
import { matchIllustration } from '@/lib/illustrations/match';
export const metadata = { title: 'Illustration review' };
/**
 * Local-only review of the approved product illustrations (preview gate applies via the layout). Uses the
 * sample catalogue and the same ProductCard / ProductImage used on every surface. Not linked from navigation.
 */
const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-4';
function Section({ id, title, children, note }: { id: string; title: string; note: string; children: React.ReactNode }) {
  return <section aria-labelledby={id} className="mt-10" data-testid={`scenario-${id}`}>
    <h2 id={id} className="font-sm-display text-2xl font-bold tracking-[-0.02em] text-sm-forest">{title}</h2>
    <p className="mt-1 max-w-3xl text-sm text-sm-muted">{note}</p>
    <div className="mt-4">{children}</div>
  </section>;
}
const PROBES: Array<[string, string | null]> = [
  ['Fresh Whole Milk 2L', 'Dairy'], ['Oat Milk Unsweetened', 'Dairy Alternatives'], ['Avonmore Long Life Milk 1L', 'Dairy'],
  ['Cadbury Dairy Milk Pots of Joy 2 Pack', 'Dairy'], ['Kerrygold Spreadable Irish Butter 200g', 'Dairy'], ['Kilmeaden Grated Mature Red Cheddar Cheese 200g', 'Dairy'],
  ['Fresh Brown Sliced Bread', 'Bakery'], ['Easy Cook Brown Rice 1kg', 'Pasta & Rice'], ["Ben's Original Jasmine Microwave Rice 220g", 'Pasta & Rice'],
  ['Carrot Batons 500g', 'Vegetables'], ['Dettol Surface Cleanser Bio Wipes 30 Pack', 'Household'], ['Kitchen Roll 2 Pack', 'Household'],
  ['Domestos Thick Bleach 750ml', 'Household'], ['Domestos Thick Toilet Bleach 1.25L', 'Household'], ['Cheddar and Salted Butter Pack', 'Dairy'],
];
export default async function IllustrationReview() {
  const now = requestTime();
  const { products } = await getPreviewCatalogue(now);
  const views = products.map(p => cardView(p, { retailer: null, imageMode: 'none', now }));
  const matched = (v: ProductCardView) => matchIllustration(v.name, v.category);
  const firstFor = manifest.illustrations.map(e => ({ entry: e, view: views.find(v => { const m = matched(v); return m.status === 'matched' && m.entry.id === e.id; }) ?? null }));
  const covered = views.filter(v => matched(v).status === 'matched').length;
  const unmatched = views.filter(v => matched(v).status !== 'matched');
  const fixturePhoto = (v: ProductCardView): ProductCardView => ({ ...v, image: { src: `${PREVIEW_BASE}/fixture-image/${encodeURIComponent(v.id)}`, kind: 'verified', alt: `${v.name} (fixture photograph)` } });
  const mixed = firstFor.filter(f => f.view).slice(0, 8).map((f, i) => (i % 2 === 0 ? fixturePhoto(f.view!) : f.view!));
  const failing = firstFor.find(f => f.entry.id === 'butter')?.view;
  const base = firstFor.find(f => f.entry.id === 'cheddar-cheese')?.view ?? views[0];
  const long: ProductCardView[] = [
    { ...base, id: 'long-1', name: 'Kilmeaden Cheese Company Extra Mature Vintage Reserve Irish Red Cheddar Cheese Block 400g', brand: 'Kilmeaden', pack: '400 g', offerName: null },
    { ...base, id: 'long-2', name: 'Cheddar', brand: null, pack: null, offerName: null },
    { ...base, id: 'long-3', name: 'Avonmore Fresh Whole Milk Value Family Size Pack Jug 3L', brand: 'Avonmore', pack: '3 L', category: 'Dairy', offerName: null },
    { ...base, id: 'long-4', name: 'Andrex Classic Clean Toilet Tissue Mega Value Pack 45 Rolls', brand: 'Andrex', pack: '45 rolls', category: 'Household', offerName: null },
  ];
  return <div className="mx-auto max-w-[1360px] px-4 pb-16 pt-6 sm:px-8">
    <h1 className="font-sm-display text-[34px] font-extrabold tracking-[-0.03em] text-sm-forest sm:text-[44px]">Illustration review</h1>
    <p className="mt-1 max-w-3xl text-sm-muted">Local review of the 12 approved illustrations in the shared product card and image component. Sample catalogue: {views.length} products, {covered} matched an illustration, {views.length - covered} use the neutral fallback. No verified photography exists yet; photographs below are first-party fixtures.</p>

    <Section id="all" title="1 · Every illustration in a product card" note="One sample product per illustration, as it appears in the catalogue. Representative artwork always carries the Illustration label.">
      <div className={GRID}>{firstFor.map(f => f.view
        ? <ProductCard key={f.entry.id} product={f.view} />
        : <p key={f.entry.id} className="rounded-xl p-3 text-sm text-sm-muted ring-1 ring-sm-border">No sample product for {f.entry.label}</p>)}</div>
    </Section>

    <Section id="mixed" title="2 · Photographs and illustrations together" note="Alternating cards carry a verified fixture photograph (no label) and an illustration (labelled). Image areas share one white frame size.">
      <div className={GRID}>{mixed.map(v => <ProductCard key={`m-${v.id}`} product={v} />)}</div>
    </Section>

    <Section id="missing" title="3 · Missing and failing images" note="Unmatched products use a neutral category symbol; a product with no usable category gets a plain package symbol; a broken photograph falls back to the next level without a broken-image icon.">
      <div className={GRID}>
        {unmatched.slice(0, 5).map(v => <ProductCard key={`u-${v.id}`} product={v} />)}
        <ProductCard product={{ ...unmatched[0], id: 'nocat', name: 'Mixed Spice Seasoning 40g', brand: null, category: null, pack: '40 g', offerName: null }} />
        {failing && <ProductCard product={{ ...failing, id: 'fail-photo', image: { src: `${PREVIEW_BASE}/fixture-image/missing-photo`, kind: 'verified' } }} />}
      </div>
    </Section>

    <Section id="long" title="4 · Long names and different pack sizes" note="Synthetic names on a sample price, for layout only. Names clamp to two lines; prices and Add buttons stay aligned across the row.">
      <div className={GRID}>{long.map(v => <ProductCard key={v.id} product={v} />)}</div>
    </Section>

    <Section id="sizes" title="5 · Sizes used across surfaces" note="Thumbnail (basket, shopping mode, lists, dashboard, receipt review), card (catalogue, homepage, alternatives) and detail (product page). Thumbnails carry the label in their alt text.">
      <ul className="flex flex-wrap items-end gap-3">{manifest.illustrations.map(e => <li key={e.id} className="w-12"><ProductImage name={firstFor.find(f => f.entry.id === e.id)?.view?.name ?? e.synonyms[0]} size="thumb" /></li>)}</ul>
      <div className="mt-4 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-3">{['milk', 'rice', 'toilet-cleaner'].map(id => { const f = firstFor.find(x => x.entry.id === id); return <ProductImage key={id} name={f?.view?.name ?? id} category={f?.view?.category} size="detail" />; })}</div>
    </Section>

    <Section id="decisions" title="6 · Matching decisions" note="Approved scopes in practice. Excluded or uncertain names get the neutral fallback; matching never affects identity, comparison, pack size or substitution.">
      <table className="w-full max-w-3xl text-sm"><thead><tr className="text-left text-xs text-sm-muted"><th scope="col" className="py-2">Product name</th><th scope="col">Category</th><th scope="col">Result</th></tr></thead>
        <tbody>{PROBES.map(([n, c]) => { const m = matchIllustration(n, c); return <tr key={n} className="border-t border-sm-border">
          <td className="py-2 pr-2">{n}</td><td className="pr-2 text-sm-muted">{c ?? 'none'}</td>
          <td className={m.status === 'matched' ? 'font-semibold text-sm-forest' : 'text-sm-muted'}>{m.status === 'matched' ? m.entry.label : m.status === 'ambiguous' ? `Fallback (fits ${m.candidates.join(' and ')})` : 'Fallback'}</td></tr>; })}</tbody></table>
    </Section>
  </div>;
}
