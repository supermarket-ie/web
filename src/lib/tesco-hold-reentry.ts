import type { TescoCollectedProduct } from './tesco-direct-collection-core';
import type { Candidate, ExecuteSql } from './tesco-supervised-collection';
import { isDeepStrictEqual } from 'node:util';
import { normaliseNetPackQuantity } from './tesco-net-pack-quantity';

// Separate from ordinary expansion: the only override is the old *hold*.
// Nothing here can grant approval, change a mapping or write a trusted price.
export type ReentryEvidence = {
  mapping: { id: string; product_id: string; canonical_name: string; canonical_brand: string | null;
    canonical_ean: string | null;
    store_product_name: string; store_brand: string | null; is_own_brand: boolean;
    store_sku: string; store_url: string; url_status: string; gtin: string | null };
  sameSkuCount: number;
  page: { id: string; requested_url: string; final_url: string; outcome: string;
    http_status: number; body_sha256: string; mode: string;
    parsed: { products: TescoCollectedProduct[]; listing: unknown } };
  sourceRun: { status: string; finished_at: string | null };
  peers: { id: string; store: string; store_product_name: string; brand: string | null;
    gtin: string | null; store_sku: string; observed_at: string; price: number;
    // True only when THIS Tesco offer and THIS peer offer have an ACTIVE strong-tier `barcode-exact-v1` exact pair
    // (current_pair_review_status: unchanged SKU and identity, evidence within 14 days). Review-tier pairs never set it.
    strongExactPair?: boolean }[];
  proven: boolean; freshTesco: boolean; pending: boolean; recentAttempt: boolean;
  // FIRST-PRICE onboarding (migration 20261113090000): a mapping with NO prior
  // success receipt, assessed for a single-use, evidence-bound approval. It may
  // stand in for `proven` in independentExactIdentity ONLY with BOTH distinct
  // fresh peers (stricter than the proven path's <=2). Every other check is
  // unchanged, and the AI verified_exact verdict is still required on top.
  firstPriceOnboarding?: boolean;
  // SELF-EVIDENCE first price (owner policy, 19 Nov 2026; flag
  // APIFY_FIRST_PRICE_SELF_EVIDENCE, default off). A first-price mapping may
  // stand on Tesco's OWN source instead of two fresh peers ONLY when
  // selfEvidenceFirstPriceReasons() is empty: positive brand, barcode, stated
  // pack, count, variant and title agreement between the canonical record, the
  // original mapping and the Tesco page, and no present peer disagreeing.
  // Every other independentExactIdentity check, the deterministic validator
  // and the AI verified_exact verdict still apply. Sharing a canonical record
  // is never treated as identity evidence, and this grants no comparison claim.
  selfEvidenceFirstPrice?: boolean;
  // A GTIN the DATABASE verified as independent for this canonical product
  // (canonical EAN or a Dunnes/SuperValu peer GTIN) via an active
  // tesco_verified_links row for this mapping's SKU. Counts as independent
  // identity support ONLY when the live Tesco GTIN carries it; every other
  // check (pack, variant, brand, peers, AI) still applies.
  verifiedBarcode?: string | null;
  // The canonical EAN counts as INDEPENDENT identity support only when its
  // provenance is recorded as independent of Tesco (product_barcode_provenance).
  // Measured 15 Nov 2026: 306 of 313 canonical EANs equal the Tesco mapping's
  // own GTIN and none equals a Dunnes/SuperValu GTIN, so by default a canonical
  // EAN is treated as Tesco-sourced: re-seeing it on a Tesco page is the same
  // evidence twice. A canonical EAN that DIFFERS from the Tesco GTIN is still
  // a conflict.
  canonicalEanIndependent?: boolean;
};
export type Reentry = { reviewId: string; sourcePageId: string; evidence: ReentryEvidence };
export type ReviewRecord = {
  id: string; store_product_id: string; source_page_id: string; evidence_snapshot: ReentryEvidence;
  independent_reason: string; reviewer_id: string | null; collector_identity: string | null;
  approval_kind: 'human' | 'machine' | 'collector'; machine_assessment: MachineAssessment | null;
  approved_at: string; expires_at: string;
  revoked: boolean; used: boolean;
};
export type MachineAssessment = {
  decision: 'verified_exact'; model: string; source: string; reason: string;
  mapping_id: string; source_page_id: string; source_body_sha256: string;
  validation: { independently_exact: true; checks: string[] };
};
const ID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function reviewedUuid(id: string): string {
  if (!ID.test(id)) throw new Error('Invalid reviewed candidate ID');
  return `'${id}'`;
}

// This is the *reviewer's* immutable, database-derived evidence bundle.
// The entire value is compared again under the runner lease both before
// reservation and inside the guarded finalisation transaction.
export function reentryEvidenceSql(storeProductId: string, sourcePageId: string) {
  return reentryEvidenceSqlWithRefs(reviewedUuid(storeProductId), reviewedUuid(sourcePageId));
}
function reentryEvidenceSqlWithRefs(storeIdSql: string, sourcePageSql: string, ownRun?: string) {
  const excludeOwn = ownRun ? `and x.run_id<>${reviewedUuid(ownRun)}` : '';
  return `(select jsonb_build_object(
    'mapping',to_jsonb(m),
    'sameSkuCount',(select count(*) from store_products x where x.store='tesco' and x.store_sku=m.store_sku),
    'page',jsonb_build_object('id',d.id,'requested_url',d.requested_url,'final_url',d.final_url,
      'outcome',d.outcome,'http_status',d.http_status,'body_sha256',d.body_sha256,'mode',d.mode,'parsed',d.parsed),
    'sourceRun',jsonb_build_object('status',r.status,'finished_at',r.finished_at),
    'peers',coalesce((select jsonb_agg(to_jsonb(q) order by q.store,q.id) from (
      select s.id,s.store,s.store_product_name,s.brand,s.gtin,s.store_sku,l.observed_at,l.price
      from store_products s join latest_prices l on l.store_product_id=s.id
      where s.product_id=m.product_id and s.store in ('dunnes','supervalu')) q),'[]'::jsonb),
    'proven',exists(select 1 from scrape_product_receipts z where z.store_product_id=m.id and z.outcome='success'),
    'freshTesco',exists(select 1 from latest_prices l where l.store_product_id=m.id),
    'pending',exists(select 1 from tesco_direct_collection_pages x where x.requested_url=m.store_url and x.outcome='pending'
      ${excludeOwn}),
    'recentAttempt',exists(select 1 from tesco_direct_collection_pages x where x.requested_url=m.store_url
      and x.created_at>now()-interval '24 hours' ${excludeOwn}
      and (x.id<>d.id or not tesco_internal.completed_evidence_source(d.id))))
    from (select s.id,s.product_id,p.canonical_name,p.brand canonical_brand,(to_jsonb(p)->>'ean') canonical_ean,
      s.store_product_name,s.brand store_brand,s.is_own_brand,s.store_sku,s.store_url,s.url_status,s.gtin
      from store_products s join products p on p.id=s.product_id
      where s.id=${storeIdSql} and s.store='tesco') m
    join tesco_direct_collection_pages d on d.id=${sourcePageSql}
    join scrape_runs r on r.id=d.run_id)`;
}

export function normalized(input: string | null | undefined) {
  // NFKD + strip combining marks (owner-approved 11 Dec 2026): "Niño" -> "nino", "Saclà" -> "sacla". Before, NFKC kept the
  // accented letter and the ASCII filter turned it into a space ("ni o"), so accented brands never matched.
  return (input ?? '').normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function sameBrand(a: string, b: string) {
  // Retailer structured brands vary in separator spacing (7UP / 7 UP).
  return normalized(a).replaceAll(' ', '') === normalized(b).replaceAll(' ', '');
}
function sameBarcode(a: string | null, b: string | null) {
  if (!a || !b || !/^\d{8,14}$/.test(a) || !/^\d{8,14}$/.test(b)) return false;
  return a.replace(/^0+/, '') === b.replace(/^0+/, '');
}
function titleSupport(a: string, b: string) {
  const excluded = new Set(['the','with','and','for','from','pack','tesco','dunnes','supervalu','stores',
    'product','products','g','kg','ml','l','litre','litres','bottle']);
  // Quantity is compared independently below. Attached measures must not
  // become lexical identity words ("100G" versus "(100 g)"). Only bounded
  // spelling/inflection equivalents are normalised; flavour words remain.
  const riceNames = /\brice\b/i.test(`${a} ${b}`);
  const tokens = (s: string) => new Set(normalized((riceNames
    ? s.replace(/\bready to heat\b/gi, 'microwave') : s)
    .replace(/([a-z])['’]([a-z])/gi, '$1$2')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:kg|g|ml|litres?|l)\b/gi, ' '))
    .replace(/\byoghurt\b/g, 'yogurt')
    .replace(/\b(stick|flake|cake|mealmaker|pudding|dog)s\b/g, '$1')
    .replace(/\bpinhead oats\b/g, 'pinhead oatmeal')
    .replace(/\bmy protein\b/g, 'myprotein')
    .replace(/\bstir fry\b/g, 'stirfry')
    .replace(/\b(?:all purpose|multi purpose)\b/g, 'multipurpose')
    .replace(/\b(?:cleaner|cleaning)\b/g, 'clean').split(' ')
    .filter(x => x.length >= 3 && !excluded.has(x) && !/^\d+$/.test(x)));
  const left = tokens(a), right = tokens(b);
  return [...left].filter(x => right.has(x)).length / Math.max(1, Math.min(left.size,right.size)) >= 0.65;
}
function qualifiers(name: string) {
  // Safety-first invariant attributes. The deterministic validator previously
  // missed "orange juice" vs "orange juice drink" and unadvertised citrus.
  const groups = [
    /\bjuice drink\b/, /\bcitrus\b/, /\blemon\b/, /\blime\b/, /\bvanilla\b/,
    /\bchocolate\b/, /\bstrawberry\b/, /\bzero\b/, /\bdiet\b/,
    /\bsugar free\b/, /\bgluten free\b/, /\borganic\b/,
    /\b(?:extra|mature) (?:strong|cheddar)\b/, /\b(?:milk|cream) chocolate\b/,
    /\bfrench onion\b/, /\bvegetable soup\b/, /\b(?:light|lighter)\b/,
    /\bbasmati\b/, /\bpilau\b/, /\blong grain\b/, /\bwholegrain\b/,
    /\brodeo\b/, /\branchos\b/, /\branchos\b.*\bcubes\b/,
  ];
  return groups.map(regex => regex.test(normalized(name)));
}
function canonicalVariantConflict(canonical: string, tesco: string) {
  const a = qualifiers(canonical), b = qualifiers(tesco);
  return a.some((flag, index) => flag !== b[index]);
}
function declaredPack(name: string) {
  // Preserve decimal measures: the general identity normalizer strips periods,
  // which used to misread "1.5L" as "5L" and reject a genuine 1500ml source.
  // A comma before exactly three digits is a thousands separator (1,500ml),
  // not a decimal. Irish/EU decimal commas such as 1,5L are also accepted.
  const n = name.normalize('NFKC').toLowerCase()
    .replace(/(\d),(\d{3})(?=\D|$)/g, '$1$2')
    .replace(/(\d),(\d{1,2})(?=\D|$)/g, '$1.$2')
    .replace(/[^a-z0-9.]+/g, ' ').trim()
    .replace(/\b(\d+)(packs?|pk)\b/g, '$1 $2');
  const multi = n.match(/\b(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|l|litres?)\b/);
  const measure = multi ?? n.match(/\b(\d+(?:\.\d+)?)\s*(kg|g|ml|l|litres?)\b/);
  let amount: string | null = null;
  if (measure) {
    const value = Number(multi ? measure[2] : measure[1]);
    const unit = multi ? measure[3] : measure[2];
    amount = unit === 'kg' ? `g:${value * 1000}` : unit === 'l' || unit.startsWith('litre')
      ? `ml:${value * 1000}` : `${unit}:${value}`;
  }
  // Retailer pages often describe a multipack as "7 sticks", "21 dental
  // sticks" or "3 bars", not "7 Pack". Never treat an undisclosed count as
  // evidence that an explicitly different count is safe.
  const count = multi ? Number(multi[1])
    : n.match(/\b(\d+)\s+(?:(?:standard|dental|jumbo|mini|large|small|sausage|reduced|salt|beef|chicken|vegetable|stock|be|good|wholemeal|seeded|ultimate|breaded|fillet|pepperoni|and|cheese|triple|pizza)\s+){0,6}(?:rolls?|sheets?|pieces?|packs?|pk|pairs?|sticks?|bars?|pouches?|sachets?|chews?|pods?|cubes?|bagels?|burgers?|pots?|tablets?|bottles?|tubes?|pockets?)\b/);
  // If a product has a stated unit size and no explicit multipack, treat it
  // conservatively as a single unit. "110g" must not silently match "3x110g".
  const units = typeof count === 'number' ? count : count ? Number(count[1]) : amount ? 1 : null;
  const total = multi && amount ? amount.replace(/:[0-9.]+$/, `:${Number(amount.split(':')[1]) * Number(multi[1])}`) : amount;
  return { amount, total, units, countExplicit: !!(multi || count) };
}
function structuredMeasure(quantity: TescoCollectedProduct['quantity']) {
  if (!quantity) return null;
  const entries = Object.entries(quantity).filter(([, value]) => Number(value) > 0);
  if (entries.length !== 1) return null;
  const [unit, value] = entries[0];
  return `${unit === 'grams' ? 'g' : unit === 'millilitres' ? 'ml' : 'piece'}:${value}`;
}
function independentPackConflict(e: ReentryEvidence, source: TescoCollectedProduct) {
  const canonical = declaredPack(e.mapping.canonical_name), tesco = declaredPack(source.name);
  const structured = structuredMeasure(source.quantity);
  if (canonical.total && tesco.total && canonical.total !== tesco.total) return true;
  if (tesco.total && structured && tesco.total !== structured) return true;
  if (canonical.amount && structured && canonical.amount !== structured
    && (tesco.units === 1 || !tesco.amount)) return true;
  if (canonical.units != null && tesco.units != null && canonical.units !== tesco.units) {
    // A mass-only plural catalogue title names a whole pack, not an explicit
    // single item. Resolve its inferred count ONLY with a positively branded
    // fresh peer stating the source count and identical complete pack measure.
    const m=e.mapping;
    const wholePackCount = !canonical.countExplicit && tesco.countExplicit
      && /\b(?:pockets|bars|biscuits|burgers|puddings|sticks|chews|treats|rolls|sachets|pouches|pots|cakes)\b/.test(normalized(m.canonical_name))
      && !m.is_own_brand && m.canonical_brand != null && source.brand != null
      && !/^(?:tesco|dunnes|supervalu)(?: |$)/.test(normalized(source.brand))
      && sameBrand(m.canonical_brand,source.brand)
      && (m.store_brand != null ? sameBrand(m.store_brand,source.brand)
        : (` ${normalized(m.store_product_name)} `).includes(` ${normalized(source.brand)} `))
      && canonical.total != null && canonical.total === tesco.total && tesco.total === structured
      && e.peers.some(peer => {
        const p=declaredPack(peer.store_product_name);
        return !!peer.observed_at && peer.price>0 && p.countExplicit && p.units===tesco.units && p.total===tesco.total
          && peer.brand!=null && sameBrand(peer.brand,source.brand!)
          && (peer.gtin==null || sameBarcode(peer.gtin,source.gtin))
          && titleSupport(source.name,peer.store_product_name)
          && !canonicalVariantConflict(source.name,peer.store_product_name);
      });
    if (!wholePackCount) return true;
  }
  return false;
}
function peerIdentityConflict(e: ReentryEvidence, source: TescoCollectedProduct, peer: ReentryEvidence['peers'][number]) {
  const tesco = declaredPack(source.name), other = declaredPack(peer.store_product_name);
  const sourceTotal = tesco.total ?? structuredMeasure(source.quantity);
  return canonicalVariantConflict(source.name, peer.store_product_name)
    || (sourceTotal != null && other.total != null && sourceTotal !== other.total)
    || (tesco.units != null && other.units != null && tesco.units !== other.units);
}
function manufacturerProductWords(title: string, brand: string) {
  const withoutPack = title
    .replace(/\b\d+\s*x\s*\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l|litres?)\b/gi, ' ')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l|litres?)\b/gi, ' ')
    .replace(/\b\d+\s*(?:packs?|pk|pieces?|bars?|bottles?)\b/gi, ' ');
  const b=normalized(brand), n=normalized(withoutPack);
  const unbranded=n.startsWith(b+' ')?n.slice(b.length+1):n;
  const ignored=new Set(['a','the','and','with','for','from','pack','bottle']);
  const words=[...new Set(unbranded.split(' ').filter(w=>w&&!ignored.has(w)))].sort().join('|');
  // The exact Barilla Rosso product has both retailer headings. This is not
  // a general tomato/sauce synonym; other recipe words remain significant.
  if (b==='barilla' && ['pesto|rosso|sauce','pesto|rosso|sauce|tomato'].includes(words)) return 'pesto|rosso';
  return words;
}
function genericManufacturerSupport(e: ReentryEvidence, source: TescoCollectedProduct) {
  const m=e.mapping, brand=source.brand;
  if(m.canonical_brand!=null||m.is_own_brand||!brand
    ||/^(?:tesco|dunnes|supervalu)(?: |$)/.test(normalized(brand))
    ||!/^[0-9]{8,14}$/.test(source.gtin??''))return false;
  const canonical=declaredPack(m.canonical_name), original=declaredPack(m.store_product_name);
  const pack=declaredPack(source.name), structured=structuredMeasure(source.quantity);
  if(canonical.total!=null||!pack.total||pack.total!==structured
    ||(original.total!=null&&original.total!==pack.total)
    ||(original.countExplicit&&original.units!==pack.units))return false;
  const b=normalized(brand);
  if(!normalized(source.name).startsWith(b+' ')
    ||(m.store_brand!=null?!sameBrand(m.store_brand,brand):!normalized(m.store_product_name).startsWith(b+' ')))return false;
  const words=manufacturerProductWords(source.name,brand);
  if(words.split('|').length<2||manufacturerProductWords(m.canonical_name,brand)!==words
    ||manufacturerProductWords(m.store_product_name,brand)!==words)return false;
  return e.peers.some(peer=>declaredPack(peer.store_product_name).total===pack.total
    &&declaredPack(peer.store_product_name).units===pack.units
    &&(peer.brand!=null?sameBrand(peer.brand,brand):normalized(peer.store_product_name).startsWith(b+' '))
    &&manufacturerProductWords(peer.store_product_name,brand)===words
    &&(peer.gtin==null||sameBarcode(peer.gtin,source.gtin))
    &&!peerIdentityConflict(e,source,peer));
}
function sufficientIndependentSupport(e: ReentryEvidence, source: TescoCollectedProduct) {
  const m=e.mapping;
  if (!source.brand || !normalized(source.brand)) return false;
  const sourceBrand = source.brand;
  // A matching canonical barcode independently establishes the Tesco identity.
  // Peer classification stays separate; Tesco/canonical conflicts still fail.
  if (e.canonicalEanIndependent === true && sameBarcode(m.canonical_ean,source.gtin)) return true;
  if (e.verifiedBarcode && sameBarcode(e.verifiedBarcode, source.gtin)) return true;
  // A generic catalogue title can omit its manufacturer and measure. Require
  // exact original/source product words and one fully matching branded pack;
  // keep every other peer unchanged and unverified for comparisons.
  if (genericManufacturerSupport(e,source)) return true;
  // Tesco can be established by ONE independently corroborating branded
  // whole pack. Retain every peer in the snapshot: a conflicting other offer
  // remains unverified and grants no comparison claim or mapping repair.
  const canonicalPack = declaredPack(m.canonical_name);
  const sourceTotal = declaredPack(source.name).total ?? structuredMeasure(source.quantity);
  const originalBrand = m.store_brand != null ? sameBrand(m.store_brand,source.brand)
    : (` ${normalized(m.store_product_name)} `).includes(` ${normalized(source.brand)} `);
  const manufacturerBrand = !m.is_own_brand && !/^(?:tesco|dunnes|supervalu)(?: |$)/.test(normalized(sourceBrand));
  if (manufacturerBrand && m.canonical_brand && sameBrand(m.canonical_brand,source.brand) && originalBrand
    && canonicalPack.total != null && canonicalPack.total === sourceTotal
    && titleSupport(m.canonical_name,source.name)
    && e.peers.some(peer => declaredPack(peer.store_product_name).total === sourceTotal
      && (peer.brand != null ? sameBrand(peer.brand,sourceBrand)
        : (` ${normalized(peer.store_product_name)} `).includes(` ${normalized(source.brand)} `))
      && (peer.gtin == null || sameBarcode(peer.gtin,source.gtin))
      && titleSupport(source.name,peer.store_product_name)
      && !peerIdentityConflict(e,source,peer))) return true;
  // Without the positive barcode path, corroborating peers must not
  // contradict the identity they are being used to establish.
  if (e.peers.some(peer=>peerIdentityConflict(e,source,peer))) return false;
  // Two fresh price records alone are not identity evidence: a same-size but
  // unrelated product at both other shops must never grant hold re-entry.
  // Require at least one corroborating peer name even for a barcode match;
  // human review separately checks the other peer's equivalence.
  if (e.peers.length && !e.peers.some(peer => titleSupport(source.name, peer.store_product_name)))
    return false;
  // A branded canonical product cannot silently compare a different branded
  // manufacturer's product just because the quantity and variant line up.
  // Generic/unbranded canonical products may have cross-retailer equivalents.
  const canonicalBrand = m.canonical_brand;
  if (canonicalBrand && e.peers.some(peer => peer.brand && !sameBrand(canonicalBrand, peer.brand)))
    return false;
  if (e.peers.length===2)
    // Keep the previously approved dual-peer safety floor unchanged.
    return true;
  if (e.peers.length===1) {
    const peer=e.peers[0];
    // One peer can corroborate identity only with a positive brand, title and
    // pack match. AI reviewer rationale alone cannot replace these checks.
    const canonical = declaredPack(m.canonical_name), tesco = declaredPack(source.name);
    const brandAnchor = m.canonical_brand ?? source.brand;
    const peerPack = declaredPack(peer.store_product_name);
    const sourceAmount = tesco.total ?? structuredMeasure(source.quantity);
    // A generic catalogue title can omit the pack. Require the ORIGINAL Tesco
    // mapping to name this manufacturer, and independent positive whole-pack
    // evidence; mere absence of a peer conflict is not enough.
    const originalBrand = m.store_brand != null ? sameBrand(m.store_brand,source.brand)
      : (` ${normalized(m.store_product_name)} `)
        .includes(` ${normalized(source.brand)} `);
    const independentlySizedOriginal = canonical.total == null && originalBrand
      && sourceAmount != null && peerPack.total === sourceAmount;
    const canonicalSupported = m.canonical_brand != null ? sameBrand(m.canonical_brand,source.brand)
      : titleSupport(m.canonical_name,source.name)
        && ((canonical.total != null && canonical.total === tesco.total) || independentlySizedOriginal);
    return canonicalSupported
      && (peer.brand==null ? normalized(peer.store_product_name).replaceAll(' ','').includes(normalized(brandAnchor).replaceAll(' ',''))
        : sameBrand(peer.brand,source.brand))
      && titleSupport(source.name,peer.store_product_name)
      && !peerIdentityConflict(e,source,peer);
  }
  // Without a fresh peer or a canonical-to-Tesco barcode, only historical
  // receipts and mapped Tesco metadata remain; those are insufficient.
  return false;
}
// FIRST-PRICE peer corroboration (owner policy, 14 Nov 2026): a mapping with
// NO prior success receipt needs TWO fresh peers, one per store (Dunnes and
// SuperValu), and EACH must independently and positively match the Tesco
// product. The general helper below accepts on the strength of ONE matching
// peer; this check never does. Returns the reasons each peer fails ([] = ok).
export function firstPricePeerReasons(source: TescoCollectedProduct, peer: ReentryEvidence['peers'][number]): string[] {
  const reasons: string[] = [];
  const tesco = declaredPack(source.name), other = declaredPack(peer.store_product_name);
  const sourceTotal = tesco.total ?? structuredMeasure(source.quantity);
  // Pack: the peer must STATE the same total (absence is not a match) and,
  // when either side states a count, the same count.
  if (sourceTotal == null) reasons.push('source_pack_unknown');
  else if (other.total == null) reasons.push('peer_pack_missing');
  else if (other.total !== sourceTotal) reasons.push('peer_pack_conflict');
  if ((tesco.countExplicit || other.countExplicit) && tesco.units !== other.units) reasons.push('peer_pack_count_conflict');
  // Brand: the peer's structured brand, or (when absent) its title, must carry
  // the Tesco product's brand.
  const brand = source.brand ?? '';
  const brandOk = !!normalized(brand) && (peer.brand != null ? sameBrand(peer.brand, brand)
    : (` ${normalized(peer.store_product_name)} `).includes(` ${normalized(brand)} `));
  if (!brandOk) reasons.push('peer_brand_conflict');
  // Variant / formulation and title.
  if (canonicalVariantConflict(source.name, peer.store_product_name)) reasons.push('peer_variant_conflict');
  if (!titleSupport(source.name, peer.store_product_name)) reasons.push('peer_title_unsupported');
  // A stated peer barcode must agree.
  if (peer.gtin != null && !sameBarcode(peer.gtin, source.gtin)) reasons.push('peer_barcode_conflict');
  if (!peer.observed_at || !(Number(peer.price) > 0)) reasons.push('peer_not_fresh');
  return reasons;
}
// PAIR-SUPPORTED peer reasons (owner-approved 11 Dec 2026, docs/proposals/tesco-identity-decisions-20261206.md section 2).
// Only for a peer with an ACTIVE strong-tier barcode-exact-v1 pair with this Tesco offer (the retailer's own search
// resolved the same GTIN to this SKU, and the pair status confirms unchanged SKU and identity within 14 days), these
// FORM-only reasons are reconciled, each under its own condition:
//   peer_title_unsupported  title wording differs ("Figrolls" vs "Fig Rolls")
//   peer_brand_conflict     the brands share a name: equal ignoring punctuation/spaces/accents, or one's words are all in
//                           the other's ("Ballymaloe" / "Ballymaloe Foods", "McCambridge" / "John McCambridge")
//   peer_pack_conflict      ONLY the SuperValu "N Pack (M unit)" form, where N equals Tesco's count and N x M equals
//                           Tesco's explicitly stated total ("4 Pack (420 g)" vs "4 X 420G"). Any other difference stays.
//   peer_pack_missing       the peer states the same count but no measure ("5 Pack" vs "5x17g")
// Variant, formulation, pack-count, barcode and freshness reasons are NEVER reconciled. The deterministic gate, the AI
// verdict and the single-use approval still apply to every first price.
const brandWords = (b: string) => new Set(normalized(b.replace(/([a-z])['’]([a-z])/gi, '$1$2')).split(' ').filter(Boolean));
function brandFormsAgree(a: string, b: string) {
  const ka = normalized(a).replaceAll(' ', ''), kb = normalized(b).replaceAll(' ', '');
  if (ka && ka === kb) return true;
  const wa = brandWords(a), wb = brandWords(b);
  if (!wa.size || !wb.size) return false;
  const [small, big] = wa.size <= wb.size ? [wa, wb] : [wb, wa];
  return [...small].every(w => big.has(w));
}
const UNIT_FACTOR: Record<string, [string, number]> = { g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000] };
function supervaluPerUnitPackMatches(peerName: string, source: TescoCollectedProduct) {
  const m = peerName.toLowerCase().match(/\b(\d+)\s*pack\s*\(\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\s*\)/);
  if (!m) return false;
  const tesco = declaredPack(source.name);
  const [unit, f] = UNIT_FACTOR[m[3]];
  const n = Number(m[1]), each = Number(m[2].replace(',', '.')) * f;
  if (!tesco.countExplicit || tesco.units !== n || !tesco.total) return false;
  const total = Math.round(n * each * 1000) / 1000;
  return tesco.total === `${unit}:${total}`;
}
export function pairSupportedPeerReasons(source: TescoCollectedProduct, peer: ReentryEvidence['peers'][number], reasons: string[]): string[] {
  if (peer.strongExactPair !== true) return reasons;
  const tesco = declaredPack(source.name), other = declaredPack(peer.store_product_name);
  return reasons.filter(r => {
    if (r === 'peer_title_unsupported') return false;
    if (r === 'peer_brand_conflict') return !(source.brand && peer.brand ? brandFormsAgree(source.brand, peer.brand)
      : !!source.brand && brandFormsAgree(source.brand, peer.store_product_name.split(/\s+/).slice(0, brandWords(source.brand).size + 1).join(' ')));
    if (r === 'peer_pack_conflict') return !supervaluPerUnitPackMatches(peer.store_product_name, source);
    if (r === 'peer_pack_missing') return !(tesco.countExplicit && other.countExplicit && tesco.units === other.units && tesco.total != null);
    return true;
  });
}
export function firstPriceCorroboration(e: ReentryEvidence, rawSource: TescoCollectedProduct) {
  const source = normaliseNetPackQuantity(rawSource);
  const stores = (e.peers ?? []).map(p => p.store).sort().join(',');
  const perPeer = (e.peers ?? []).map(p => ({ store: p.store, id: p.id, pairSupported: p.strongExactPair === true,
    reasons: pairSupportedPeerReasons(source, p, firstPricePeerReasons(source, p)) }));
  const ok = stores === 'dunnes,supervalu' && perPeer.every(p => p.reasons.length === 0);
  return { ok, stores, perPeer };
}
// SELF-EVIDENCE first price: the reasons Tesco's own source does NOT establish
// the exact canonical product on its own ([] = it does). Every check is a
// POSITIVE agreement; absence of evidence is a reason, never a pass.
// Retailer names (spacing-insensitive) and known retailer own-label sub-brands.
const RETAILER_BRAND = /^(?:tesco|dunnes|super ?valu|centra|aldi|lidl)(?: |$)/;
const RETAILER_SUB_BRANDS = new Set([
  'finest', 'stockwell', 'hearty food co', 'creamfields', 'eastmans', 'ms mollys', 'growers harvest',
  'willow farms', 'boswell farms', 'woodside farms', 'rosedene farms', 'nightingale farms', 'redmere farms',
  'suntrail farms', 'bay fishmongers', 'butchers choice', 'romano', 'h w nevills', 'fresh ideas', 'plant chef',
  'wicked kitchen', 'simply better', 'my family favourites', 'st bernard', 'everyday essentials', 'daily basics',
]);
export const retailerOwnBrand = (brand: string) => {
  const b = normalized(brand.replace(/([a-z])['’]([a-z])/gi, '$1$2'));
  return RETAILER_BRAND.test(b) || RETAILER_SUB_BRANDS.has(b);
};
// Identity words of a title: no brand words, pack/measure tokens or connectives,
// with a plural "s" folded. Used for exact word coverage (stricter than titleSupport).
const IDENTITY_STOPWORDS = new Set(['and', 'with', 'of', 'the', 'in', 'a', 'for', 'from', 'pack', 'pk', 'x']);
function identityWords(title: string, brand: string): Set<string> {
  const b = normalized(brand.replace(/([a-z])['’]([a-z])/gi, '$1$2'));
  let n = normalized(title.replace(/([a-z])['’]([a-z])/gi, '$1$2')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:x\s*\d+(?:[.,]\d+)?\s*)?(?:kg|g|ml|cl|l|ltr|litres?)\b/gi, ' '));
  // Remove ONE brand phrase (leading if present), never every brand word, so a
  // repeated brand word used as a variant ("Paso Paso") still counts.
  if (b) n = ` ${n} `.replace(` ${b} `, ' ').trim();
  // Bare numbers are KEPT: "2% Fat" vs "0% Fat" and "5 Grain" vs "7 Grain" are
  // identity (measures were stripped above and are checked separately).
  return new Set(n.split(' ').filter(w => w && !IDENTITY_STOPWORDS.has(w))
    .map(w => w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)
    .map(w => w === 'yoghurt' ? 'yogurt' : w));
}
// A peer that simply omits its pack size is not a contradiction; every other
// first-price peer reason (brand, variant, title, pack, count, barcode) is.
const SELF_EVIDENCE_TOLERATED_PEER_REASONS = new Set(['peer_pack_missing']);
export function selfEvidenceFirstPriceReasons(e: ReentryEvidence, rawSource: TescoCollectedProduct): string[] {
  const m = e.mapping, source = normaliseNetPackQuantity(rawSource);
  const reasons: string[] = [];
  if (e.proven || e.firstPriceOnboarding !== true) reasons.push('not_first_price');
  if (Number(e.sameSkuCount) !== 1) reasons.push('shared_sku');
  // Manufacturer-branded canonical products only. Own-label and unbranded
  // canonical records rely on cross-retailer judgement Tesco cannot supply.
  if (m.is_own_brand) reasons.push('own_brand');
  const brand = source.brand ?? '';
  if (!m.canonical_brand) reasons.push('canonical_brand_missing');
  if (!normalized(brand) || retailerOwnBrand(brand)
    || (m.canonical_brand != null && retailerOwnBrand(m.canonical_brand))) reasons.push('source_brand_not_manufacturer');
  else {
    if (m.canonical_brand && !sameBrand(m.canonical_brand, brand)) reasons.push('canonical_brand_conflict');
    const originalBrand = m.store_brand != null ? sameBrand(m.store_brand, brand)
      : (` ${normalized(m.store_product_name)} `).includes(` ${normalized(brand)} `);
    if (!originalBrand) reasons.push('mapping_brand_unsupported');
  }
  // SKU and the product's own URL.
  if (source.sku !== m.store_sku || source.url !== m.store_url
    || m.store_url !== `https://www.tesco.ie/shop/en-IE/products/${m.store_sku}`) reasons.push('sku_or_url_mismatch');
  // Barcode: Tesco must state one, and every recorded barcode must agree.
  if (!/^\d{8,14}$/.test(source.gtin ?? '')) reasons.push('source_barcode_missing');
  else {
    if (m.gtin != null && !sameBarcode(m.gtin, source.gtin)) reasons.push('mapping_barcode_conflict');
    if (m.canonical_ean != null && !sameBarcode(m.canonical_ean, source.gtin)) reasons.push('canonical_barcode_conflict');
  }
  // Pack: the canonical record must STATE the same total the Tesco page states,
  // the structured quantity must agree, and stated counts must agree.
  const canonical = declaredPack(m.canonical_name), tesco = declaredPack(source.name);
  const original = declaredPack(m.store_product_name), structured = structuredMeasure(source.quantity);
  const sourceTotal = tesco.total ?? structured;
  if (canonical.total == null) reasons.push('canonical_pack_missing');
  else if (sourceTotal == null || canonical.total !== sourceTotal) reasons.push('pack_mismatch');
  if (structured == null) reasons.push('source_structured_measure_missing');
  if ((canonical.countExplicit || tesco.countExplicit) && canonical.units !== tesco.units) reasons.push('pack_count_conflict');
  if (original.total != null && original.total !== sourceTotal) reasons.push('mapping_pack_conflict');
  if (original.countExplicit && original.units !== tesco.units) reasons.push('mapping_pack_count_conflict');
  if (independentPackConflict(e, source)) reasons.push('pack_conflict');
  // Variant / formulation and product words, against canonical AND the original mapping.
  if (canonicalVariantConflict(m.canonical_name, source.name)) reasons.push('canonical_variant_conflict');
  if (canonicalVariantConflict(m.store_product_name, source.name)) reasons.push('mapping_variant_conflict');
  if (!titleSupport(m.canonical_name, source.name)) reasons.push('canonical_title_unsupported');
  if (!titleSupport(m.store_product_name, source.name)) reasons.push('mapping_title_unsupported');
  // Exact word coverage (titleSupport alone tolerates an ADDED variant such as
  // "No Added Sugar" or "Spicy"): every canonical identity word must appear on
  // the Tesco page, and every Tesco identity word must appear in the canonical
  // name or the original mapping title.
  if (brand) {
    const src = identityWords(source.name, brand), can = identityWords(m.canonical_name, brand);
    const known = new Set([...can, ...identityWords(m.store_product_name, brand)]);
    const missing = [...can].filter(w => !src.has(w)), extra = [...src].filter(w => !known.has(w));
    if (missing.length) reasons.push(`canonical_words_missing:${missing.join('+')}`);
    if (extra.length) reasons.push(`source_words_unexplained:${extra.join('+')}`);
  }
  // Current price on the page itself.
  if (!source.available || source.currency !== 'EUR' || !(Number(source.price) > 0)) reasons.push('no_current_price');
  // A present fresh peer may not CONTRADICT the identity (it is not required).
  for (const p of e.peers ?? []) {
    const r = firstPricePeerReasons(source, p).filter(x => !SELF_EVIDENCE_TOLERATED_PEER_REASONS.has(x));
    if (r.length) reasons.push(`peer_disagrees:${p.store}=${r.join('+')}`);
  }
  return reasons;
}
export function independentExactIdentity(e: ReentryEvidence, live?: TescoCollectedProduct): boolean {
  const m = e.mapping, rawSource = e.page?.parsed?.products?.[0];
  const source=rawSource?normaliseNetPackQuantity(rawSource):rawSource;
  // Self-evidence stands in for the two-peer requirement ONLY when flagged on
  // the evidence AND every positive self-evidence check passes.
  const selfEvidence = !!m && !!source && e.selfEvidenceFirstPrice === true
    && selfEvidenceFirstPriceReasons(e, source).length === 0;
  if (!m || !source || e.page.parsed.products.length !== 1 || e.page.parsed.listing != null
    || Number(e.sameSkuCount) !== 1
    || !(e.proven || (e.firstPriceOnboarding === true && Array.isArray(e.peers) && e.peers.length === 2) || selfEvidence)
    || e.freshTesco || e.pending || e.recentAttempt
    || m.url_status !== 'resolved' || !/^\d{6,12}$/.test(m.store_sku)
    || m.store_url !== `https://www.tesco.ie/shop/en-IE/products/${m.store_sku}`
    || e.page.outcome !== 'ok' || Number(e.page.http_status) !== 200 || e.page.mode !== 'products'
    || !/^[a-f0-9]{64}$/.test(e.page.body_sha256)
    || e.page.requested_url !== m.store_url || e.page.final_url !== m.store_url
    || !['success', 'degraded'].includes(e.sourceRun?.status) || !e.sourceRun?.finished_at
    || !Array.isArray(e.peers) || e.peers.length>2
    || new Set(e.peers.map(p => p.store)).size !== e.peers.length
    || e.peers.some(p=>!['dunnes','supervalu'].includes(p.store))
    || e.peers.some(p => !p.observed_at || !p.store_product_name || !(Number(p.price) > 0))
    || source.sku !== m.store_sku || source.url !== m.store_url
    || !source.name || !source.brand || !source.quantity
    // Same GTIN regardless of leading-zero padding ("5000237130612" recorded vs Tesco's "05000237130612"); any
    // other difference, or a recorded GTIN the page does not state, is still a conflict.
    || (m.gtin != null && !sameBarcode(m.gtin, source.gtin))
    || (m.canonical_ean != null && !sameBarcode(m.canonical_ean,source.gtin))
    || (m.store_brand != null && !sameBrand(m.store_brand, source.brand))
    || (m.canonical_brand != null && !sameBrand(m.canonical_brand, source.brand))
    || independentPackConflict(e, source)
    || canonicalVariantConflict(m.canonical_name, source.name)
    || !(selfEvidence || sufficientIndependentSupport(e,source))
    // First price: BOTH peers must independently match (never one of two),
    // unless the flagged self-evidence checks above all passed.
    || (!e.proven && !(selfEvidence || firstPriceCorroboration(e, source).ok))) return false;
  // The source's exact brand, pack, barcode and variant become immutable
  // constraints on the NEW live page. A changed SKU/name/pack/brand/GTIN
  // cannot inherit the approval. New price is never taken from the source.
  if (!live) return true;
  live=normaliseNetPackQuantity(live);
  return live.sku === source.sku && live.url === source.url
    && !!live.available && live.currency === 'EUR' && live.price !== null && live.price > 0
    && normalized(live.name) === normalized(source.name)
    && normalized(live.brand) === normalized(source.brand)
    && JSON.stringify(live.quantity) === JSON.stringify(source.quantity)
    && (source.identityDetails == null || isDeepStrictEqual(source.identityDetails,live.identityDetails))
    && (source.gtin == null || live.gtin === source.gtin)
    && !canonicalVariantConflict(m.canonical_name, live.name);
}

// The legacy lexical validator can reject an exact, independently evidenced
// held product solely because the canonical description is incomplete or uses
// a different measurement convention. These canonical evidence predicates may be
// resolved only by an approved, evidence-bound hold re-entry, and only after
// the original source and NEW live product pass the stronger positive gate.
// In particular, no conflict, missing price, SKU ambiguity or ordinary
// expansion/renewal may use this exception.
const REVIEWED_CANONICAL_EVIDENCE_GAPS = new Set([
  'candidate does not establish full exact canonical identity',
  'measureExactnessFailed',
]);
export function reviewedCanonicalEvidenceGap(
  evidence: ReentryEvidence, live: TescoCollectedProduct, reasons: readonly string[],
): boolean {
  const canonical=declaredPack(evidence.mapping.canonical_name), source=declaredPack(live.name);
  const original=declaredPack(evidence.mapping.store_product_name);
  // Only the independently proven INFERRED count discrepancy may resolve the
  // legacy pack predicate. Explicit source/original counts remain constraints.
  const inferredCountGap=!canonical.countExplicit && canonical.units===1
    && source.countExplicit && source.units!=null && source.units>1
    && (!original.countExplicit || original.units===source.units)
    && (original.total==null || original.total===source.total)
    && !independentPackConflict(evidence,live);
  return reasons.length > 0 && reasons.every(reason => REVIEWED_CANONICAL_EVIDENCE_GAPS.has(reason)
      || (reason==='packExactnessFailed' && inferredCountGap))
    // The gap route never uses self-evidence: it keeps its two-peer floor.
    && independentExactIdentity({ ...evidence, selfEvidenceFirstPrice: false }, live);
}

// A human review still needs an authenticated reviewer; a collector decision
// instead has the fixed SQL-bridge actor bound by the database's narrow,
// invoker-rights recovery function. Neither can be inferred by this runner.
export function approvedReview(r: ReviewRecord, current: ReentryEvidence | null): boolean {
  const snap = r.evidence_snapshot;
  const accountableActor = (r.approval_kind === 'human' || r.approval_kind === 'machine')
    ? !!r.reviewer_id && ID.test(r.reviewer_id) && r.collector_identity == null
    : r.approval_kind === 'collector' && r.reviewer_id == null
      && r.collector_identity === 'postgres:supervised_sql_bridge';
  return !!current && !r.revoked && !r.used
    && accountableActor && r.independent_reason.trim().length >= 30
    && (r.approval_kind === 'human' || ((r.approval_kind === 'machine' || r.approval_kind === 'collector')
      && r.machine_assessment?.decision === 'verified_exact'
      && typeof r.machine_assessment.model === 'string' && r.machine_assessment.model.trim().length >= 3
      && typeof r.machine_assessment.reason === 'string' && r.machine_assessment.reason.trim().length >= 30
      && r.machine_assessment.mapping_id === r.store_product_id
      && r.machine_assessment.source_page_id === r.source_page_id
      && r.machine_assessment.source_body_sha256 === snap?.page?.body_sha256
      && r.machine_assessment.validation?.independently_exact === true))
    && Date.parse(r.approved_at) <= Date.now() && Date.parse(r.expires_at) > Date.now()
    && r.store_product_id === snap?.mapping?.id && r.source_page_id === snap?.page?.id
    && JSON.stringify(snap) === JSON.stringify(current)
    && independentExactIdentity(current);
}

export async function selectReviewedCandidates(execute: ExecuteSql, reviewIds: string[]): Promise<Candidate[]> {
  if (!reviewIds.length || reviewIds.length > 100 || new Set(reviewIds).size !== reviewIds.length)
    throw new Error('Select 1–100 distinct reviewed candidate IDs');
  reviewIds.forEach(reviewedUuid);
  const selected: Candidate[] = [];
  for (const reviewId of reviewIds) {
    const [row] = await execute(`select v.*,exists(select 1 from tesco_hold_reentry_revocations x where x.review_id=v.id) revoked,
      exists(select 1 from tesco_hold_reentry_uses x where x.review_id=v.id) used,
      ${reentryEvidenceSqlWithRefs('v.store_product_id', 'v.source_page_id')} evidence
      from tesco_hold_reentry_reviews v where v.id=${reviewedUuid(reviewId)}`);
    const r = row as unknown as ReviewRecord & { evidence: ReentryEvidence | null } | undefined;
    if (!r || !r.evidence || !approvedReview(r, r.evidence)) continue;
    const m = r.evidence.mapping;
    selected.push({ ...m, observed_at: null, price: null, due: false, held: true, proven: true,
      overlap: r.evidence.peers.length, peers: [{ id: m.id, product_id: m.product_id, canonical_name: m.canonical_name,
        canonical_brand: m.canonical_brand, store_product_name: m.store_product_name, store_brand: m.store_brand,
        is_own_brand: m.is_own_brand, store_sku: m.store_sku, store_url: m.store_url, url_status: m.url_status }],
      reentry: { reviewId: r.id, sourcePageId: r.source_page_id, evidence: r.evidence } });
  }
  if (new Set(selected.map(c => c.store_url)).size !== selected.length)
    throw new Error('Overlapping reviewed approvals for the same Tesco URL');
  return selected;
}

// Runtime assertions use exactly the same query shape as selection, and include
// revocation and one-time use. No run can change the evidence after selection.
export function assertReentry(target: Candidate, runId: string, reserved: boolean) {
  if (!target.reentry) return '';
  const id = reviewedUuid(target.reentry.reviewId);
  const evidence = reentryEvidenceSqlWithRefs('v.store_product_id', 'v.source_page_id', reserved ? runId : undefined);
  const encoded = literalEvidence(target.reentry.evidence);
  return `perform 1 from tesco_hold_reentry_reviews where id=${id} for update;
    perform 1 from tesco_direct_collection_pages where id=${reviewedUuid(target.reentry.sourcePageId)} for share;
    perform 1 from store_products where id=${reviewedUuid(target.id)} for share;
    if not exists(select 1 from tesco_hold_reentry_reviews v where v.id=${id}
      and v.store_product_id=${reviewedUuid(target.id)}
      and v.source_page_id=${reviewedUuid(target.reentry.sourcePageId)}
      and v.approved_at<=now() and v.expires_at>now()
      and ((v.approval_kind in ('human','machine') and v.reviewer_id is not null and v.collector_identity is null)
        or (v.approval_kind='collector' and v.reviewer_id is null
          and v.collector_identity='postgres:supervised_sql_bridge'))
      and length(trim(v.independent_reason))>=30
      and (v.approval_kind='human' or (v.approval_kind in ('machine','collector')
        and v.machine_assessment->>'decision'='verified_exact'
        and v.machine_assessment->>'mapping_id'=v.store_product_id::text
        and v.machine_assessment->>'source_page_id'=v.source_page_id::text
        and v.machine_assessment->>'source_body_sha256'=v.evidence_snapshot #>> '{page,body_sha256}'))
      and v.evidence_snapshot=${encoded}::jsonb
      and ${evidence}=${encoded}::jsonb
      and not exists(select 1 from tesco_hold_reentry_revocations x where x.review_id=v.id)
      and ${reserved ? `exists(select 1 from tesco_hold_reentry_uses u where u.review_id=v.id and u.run_id=${reviewedUuid(runId)})`
        : 'not exists(select 1 from tesco_hold_reentry_uses u where u.review_id=v.id)'})
    then raise exception 'reentry_review_changed_or_used'; end if;`;
}
export function consumeReentry(target: Candidate, runId: string) {
  return target.reentry ? `insert into tesco_hold_reentry_uses(review_id,run_id)
    values(${reviewedUuid(target.reentry.reviewId)},${reviewedUuid(runId)});` : '';
}
function literalEvidence(value: unknown) {
  return `E'${JSON.stringify(value).replaceAll('\\', '\\\\').replaceAll("'", "''").replaceAll('$', '\\044')}'`;
}

// Read-only predicates shared by the separate, evidence-first metadata repair.
export { declaredPack, sameBrand, sameBarcode, titleSupport, canonicalVariantConflict, structuredMeasure };
