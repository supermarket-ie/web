// REVIEW-tier acceptance for EXISTING Dunnes/SuperValu offers (policy barcode-review-ai-v1, migration 20261126090000).
// One-off ECS task (governed retailer requests, Bedrock task role); dry run unless APPLY=1; ALLOW_AI_REVIEW=1 required.
//
// 11 Dec 2026: 190 of the 203 three-priced but unverified products have a REVIEW-tier barcode resolution that points at the
// Dunnes/SuperValu offer ALREADY on the record. The existing review routes only attach NEW offers (supervalu-review-attach:
// record without a SuperValu offer; dunnes-barcode-renewal: offers unpriced for 7 days), so these were never accepted and the
// machine run never paired them. Same checks as scripts/supervalu-review-attach.ts, per target {tesco_offer_id, offer_id, store}:
//   1. reference = the Tesco offer's own latest retained provider item (name, brand, GTIN);
//   2. a FRESH governed search for the GTIN at that retailer (every query form): REVIEW tier for exactly the offer's SKU;
//   3. a governed SKU-bound capture of the offer (title must equal the search result title);
//   4. deterministic: assessBarcodeHit no conflict, wording-only notes, reviewPrecheck (no unstated number/flavour/variant/size);
//   5. independent AI (assessReviewIdentity) verified_exact with every material fact true;
//   6. APPLY: append the review-tier observation, retain the capture, accept_barcode_review_association (database re-checks).
// Nothing here writes a price, a mapping or a pair approval; the machine pair-approval run then decides pairs.
// Env: T = base64(brotli(JSON targets)), APPLY, ALLOW_AI_REVIEW=1.
import { brotliDecompressSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { assessBarcodeHit, classifyBarcodeResult, normaliseGtin, type SearchHit } from '../src/lib/barcode-matching';
import { assessReviewIdentity, decideReview, REVIEW_POLICY_VERSION, reviewPrecheck, type ReviewAssessment } from '../src/lib/barcode-review-identity';
import { isOwnLabel } from '../src/lib/comparison-policy';
import { captureOfferEvidence, closeEvidenceRuns, retainEvidence, type EvidenceOffer } from '../src/lib/pair-evidence';
import { withRetailerRequestSlot } from '@/lib/retailer-request-governor';
import { supabaseAdmin as sb } from '@/lib/supabase';
type Target = { tesco_offer_id: string; offer_id: string; store: 'dunnes' | 'supervalu' };
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const APPLY = process.env.APPLY === '1';
const WORDING_ONLY = /^(extra_words|substitution):/;
const EXCLUDED = /alcohol|beer|wine|spirit|cider|lager|whiskey|vodka|gin\b|tobacco|cigar|vape|clothing|apparel/i;
const log = (o: Record<string, unknown>) => console.log(JSON.stringify(o));
const HOST = { dunnes: ['https://storefrontgateway.dunnesstoresgrocery.com/api/stores/258', 'https://www.dunnesstoresgrocery.com'],
  supervalu: ['https://storefrontgateway.supervalu.ie/api/stores/5550', 'https://shop.supervalu.ie'] } as const;
async function search(store: Target['store'], form: string) {
  const [api, site] = HOST[store];
  const endpoint = `${api}/search?q=${encodeURIComponent(form)}&take=5&page=1&skip=0`, at = new Date().toISOString();
  const body = await withRetailerRequestSlot(store, async () => {
    const r = await fetch(endpoint, { headers: { Accept: 'application/json, text/plain, */*', 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/125 Safari/537.36',
      'x-site-host': site, 'x-site-location': 'HeadersBuilderInterceptor', 'x-correlation-id': crypto.randomUUID(), 'x-shopping-mode': '22222222-2222-2222-2222-222222222222' },
      redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(20000) });
    const t = await r.text();
    if (r.status !== 200) throw new Error(`${store} HTTP ${r.status}`);
    return t;
  });
  const j = JSON.parse(body);
  const items = (Array.isArray(j?.items) ? j.items : []).slice(0, 5).map((s: Row) => ({ sku: String(s?.sku ?? ''), name: typeof s?.name === 'string' ? s.name : '',
    brand: typeof s?.brand === 'string' ? s.brand : null, unitOfSize: s?.unitOfSize ?? null }));
  return { form, endpoint, at, body, total: Number.isFinite(Number(j?.total)) ? Number(j.total) : items.length, items };
}
const missingWords = (notes: string[]) => notes.flatMap(n => {
  const m = /^(?:extra_words|substitution):([^|]*)\|/.exec(n);
  return m && m[1] ? [`title_words_missing:${m[1]}`] : [];
});
async function main() {
  if (process.env.ALLOW_AI_REVIEW !== '1') throw new Error('review_not_authorised: set ALLOW_AI_REVIEW=1');
  const list = JSON.parse(brotliDecompressSync(Buffer.from(process.env.T ?? '', 'base64')).toString('utf8')) as Target[];
  const tally: Record<string, number> = {}; const bump = (k: string) => { tally[k] = (tally[k] ?? 0) + 1; };
  const runs: Partial<Record<EvidenceOffer['store'], string>> = {};
  let accepted = 0;
  for (const t of list.slice(0, 120)) {
    try {
      const { data: tesco } = await sb.from('store_products').select('id,product_id,store,store_sku').eq('id', t.tesco_offer_id).maybeSingle();
      const { data: offer } = await sb.from('store_products').select('id,product_id,store,store_sku,store_url').eq('id', t.offer_id).maybeSingle();
      if (!tesco || tesco.store !== 'tesco' || !offer || offer.store !== t.store || offer.product_id !== tesco.product_id || !offer.store_sku || !offer.store_url) { bump('target_invalid'); continue; }
      const { data: ev } = await sb.from('tesco_apify_provider_evidence').select('id,sku,name:raw_item->>name,brand:raw_item->>brand_name,gtin:raw_item->>gtin,net:raw_item->>net_contents')
        .eq('store_product_id', tesco.id).eq('sku', tesco.store_sku).order('captured_at', { ascending: false }).limit(1).maybeSingle();
      if (!ev?.name || !ev?.brand) { bump('tesco_reference_invalid'); continue; }
      if (EXCLUDED.test(String(ev.name))) { bump('excluded_category'); continue; }
      const g = normaliseGtin(String(ev.gtin ?? '')); if (!g.ok) { bump('bad_gtin'); continue; }
      const forms = [];
      for (const f of g.queryForms) forms.push(await search(t.store, f));
      const items: SearchHit[] = [...new Map(forms.flatMap(f => f.items).filter((i: Row) => i.sku).map((i: Row) => [i.sku, i])).values()] as SearchHit[];
      const cls = classifyBarcodeResult({ name: String(ev.name), brand: String(ev.brand) }, items, g.retail) as Row;
      if (cls.tier !== 'review' || String(cls.sku) !== String(offer.store_sku)) { bump(`barcode_not_review_of_sku:${cls.tier ?? cls.outcome}`); continue; }
      const title = items.find(i => i.sku === String(offer.store_sku))!.name;
      const resp = await captureOfferEvidence({ id: offer.id, store: t.store, store_sku: String(offer.store_sku), store_url: offer.store_url }, title);
      if (!resp || resp.sku !== String(offer.store_sku)) { bump('no_direct_capture'); continue; }
      const rName = String(resp.identity.title ?? ''), rBrand = (resp.identity.brand as string | null) ?? null;
      const a = assessBarcodeHit({ name: String(ev.name), brand: String(ev.brand) }, { sku: String(offer.store_sku), name: rName, brand: rBrand });
      const structural: string[] = [...a.conflicts.map(c => `identity:${c}`), ...a.review.filter(r => !WORDING_ONLY.test(r)).map(r => `identity_review:${r}`)];
      if (!rBrand || isOwnLabel(rName) || isOwnLabel(rBrand)) structural.push('brand_missing_or_own_label');
      const text = `${String(resp.identity.description ?? '')} ${String(resp.identity.ingredients ?? '')}`;
      const pre = reviewPrecheck({ confirmationReasons: [...structural, ...missingWords(a.review)], barcodeSearch: { gtin: g.retail, skus: items.map(i => i.sku) },
        sku: String(offer.store_sku), retailerText: text, tescoName: String(ev.name), retailerName: rName });
      let ai: ReviewAssessment | null = null;
      if (pre.eligible) {
        try {
          ai = await assessReviewIdentity({ tesco: { name: String(ev.name), brand: String(ev.brand), gtin: g.retail, quantity: ev.net ?? null },
            retailer: { store: t.store, sku: String(offer.store_sku), name: rName, brand: rBrand, size: null, description: String(resp.identity.description ?? ''), ingredients: String(resp.identity.ingredients ?? '') } });
        } catch (e) { log({ event: 'review_ai_error', sku: offer.store_sku, message: e instanceof Error ? e.message.slice(0, 160) : String(e) }); }
      }
      const d = decideReview(pre, ai);
      log({ event: d.accept ? 'review_accepted' : 'review_held', policy: REVIEW_POLICY_VERSION, store: t.store, sku: offer.store_sku, ref: ev.name, title: rName,
        reasons: d.reasons, ai: ai ? { decision: ai.decision, rationale: ai.rationale } : null, apply: APPLY });
      if (!d.accept) { bump(`held:${(d.reasons[0] ?? '').split(':')[0]}`); continue; }
      if (!APPLY) { bump('would_accept'); continue; }
      const f = forms.find(x => x.items.some((i: Row) => i.sku === String(offer.store_sku))) ?? forms[0];
      const { error: oe } = await sb.from('retailer_barcode_observations').insert({ gtin: g.retail, gtin_kind: g.kind, gtin_origin_store: 'tesco', gtin_origin_sku: String(tesco.store_sku),
        gtin_origin_store_product_id: tesco.id, gtin_origin_evidence: { table: 'tesco_apify_provider_evidence', id: ev.id, field: 'raw_item.gtin', tesco_name: ev.name, tesco_brand: ev.brand },
        store: t.store, evidence_kind: 'sku_found_by_gtin_search', query: f.form, endpoint: f.endpoint, http_status: 200, result_total: f.total, result_items: f.items,
        query_forms: forms.map(x => x.form), response_sha256: createHash('sha256').update(f.body).digest('hex'), response_body: f.body, resolved_sku: String(offer.store_sku),
        outcome: 'identity_consistent', tier: 'review', identity_reasons: [], review_reasons: cls.review, title_agreement: cls.agreement, rule_version: 'barcode-v5', observed_at: f.at });
      if (oe) { bump('observation_refused'); log({ event: 'observation_refused', sku: offer.store_sku, message: oe.message }); continue; }
      const responseId = await retainEvidence(sb, resp, offer.id, runs);
      const { error } = await sb.rpc('accept_barcode_review_association', { p_origin_offer: tesco.id, p_gtin: g.retail, p_store: t.store, p_offer: offer.id,
        p_response: responseId, p_model: ai, p_checks: { structural: 'pass', wording_only: 'pass', barcode_fresh_search: 'pass', notes: a.review, policy: REVIEW_POLICY_VERSION },
        p_reason: `Policy ${REVIEW_POLICY_VERSION}: ${t.store} GTIN search resolved exactly SKU ${offer.store_sku} (existing offer) at review tier for Tesco "${ev.name}"; page "${rName}"; structural checks passed; independent AI verified_exact.`.slice(0, 500) });
      if (error) { bump('db_refused'); log({ event: 'accept_refused', sku: offer.store_sku, message: error.message }); continue; }
      accepted++; bump('accepted');
    } catch (e) {
      bump('error'); log({ event: 'error', message: e instanceof Error ? e.message.slice(0, 160) : String(e) });
      if (/circuit|blocked|slot|HTTP 403|HTTP 429/i.test(String(e))) break;
    }
  }
  await closeEvidenceRuns(sb, runs);
  log({ event: 'summary', apply: APPLY, policy: REVIEW_POLICY_VERSION, targets: list.length, accepted, tally });
}
main().catch(e => { console.error(e); process.exit(1); });
