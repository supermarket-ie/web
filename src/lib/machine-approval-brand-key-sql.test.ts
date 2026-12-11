// Brand-key comparison (migration 20261212090000) on the REAL ledger, durable-approval, barcode and review migrations.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

const P = '7c000000-0000-0000-0000-0000000000c1', P2 = '7c000000-0000-0000-0000-0000000000c2';
const T = '7c000000-0000-0000-0000-0000000000a1', S = '7c000000-0000-0000-0000-0000000000b1', D = '7c000000-0000-0000-0000-0000000000d1';
const TSKU = '258147391', SSKU = '1017371000', DSKU = '100118355', GTIN = '5000157062673';
const TURL = `https://www.tesco.ie/shop/en-IE/products/${TSKU}`;
const SURL = `https://shop.supervalu.ie/sm/delivery/rsid/5550/product/heinz-cream-of-tomato-soup-400-g-id-${SSKU}`;
const DURL = `https://www.dunnesstoresgrocery.com/sm/delivery/rsid/258/product/details/heinz-cream-of-tomato-soup-400g/${DSKU}`;
const DAPI = `https://storefrontgateway.dunnesstoresgrocery.com/api/stores/258/products/${DSKU}`;
const POLICY = 'barcode-exact-v1';
const tescoParsed = (o: Record<string, unknown> = {}) => JSON.stringify({ products: [{ sku: TSKU, name: 'Heinz Cream Of Tomato Soup 400G', brand: 'HEINZ', gtin: `0${GTIN}`,
  quantity: { grams: 400 }, identityDetails: { packSize: [{ units: 'G', value: 400 }] }, ...o }] });
const identity = (o: Record<string, unknown> = {}) => JSON.stringify({ title: 'Heinz Cream of Tomato Soup (400 g)', brand: 'Heinz', manufacturer: null, manufacturerProductCode: null,
  gtin: null, description: 'x', ingredients: null, quantity: null, packSize: null, packCount: null, variant: null, flavour: null, formulation: null, ...o });

let db: PGlite;
async function page(o: Record<string, unknown> = {}, at = `now() - interval '1 hour'`) {
  return (await db.query<{ id: string }>(`insert into public.tesco_direct_collection_pages(requested_url, final_url, outcome, http_status, body_sha256, parsed, created_at)
    values ($1, $1, 'ok', 200, $2, $3::jsonb, ${at}) returning id`, [TURL, 'c'.repeat(64), tescoParsed(o)])).rows[0].id;
}
async function response(store: 'supervalu' | 'dunnes', o: { identity?: Record<string, unknown>; at?: string; kind?: string; requested?: string; offer?: string } = {}) {
  const sku = store === 'supervalu' ? SSKU : DSKU, url = store === 'supervalu' ? SURL : DURL;
  const kind = o.kind ?? (store === 'supervalu' ? 'captured_product' : 'captured_product_api');
  const req = o.requested ?? (kind === 'captured_product_api' ? DAPI : url);
  return (await db.query<{ id: string }>(`insert into public.retailer_identity_responses(store, sku, product_url, requested_url, final_url, retrieved_at,
    content_type, body_text, parser_version, source_kind, source_path, identity, run_uuid, store_product_id)
    values ($1, $2, $3, $4, $4, ${o.at ?? `now() - interval '1 hour'`}, 'application/json', '{"x":1}', 'retailer-identity-response-v3', $5, '$.product', $6::jsonb, gen_random_uuid(), $7) returning id`,
    [store, sku, url, req, kind, identity(o.identity), o.offer ?? (store === 'supervalu' ? S : D)])).rows[0].id;
}
async function association(store: 'supervalu' | 'dunnes', sku = store === 'supervalu' ? SSKU : DSKU) {
  const body = `{"total":1,"items":[{"sku":"${sku}"}],"s":"${store}${sku}"}`;
  const ep = store === 'supervalu' ? 'https://storefrontgateway.supervalu.ie/api/stores/5550/search' : 'https://storefrontgateway.dunnesstoresgrocery.com/api/stores/258/search';
  await db.query(`insert into public.retailer_barcode_observations(gtin, gtin_kind, gtin_origin_store, gtin_origin_sku, gtin_origin_store_product_id, gtin_origin_evidence,
    store, evidence_kind, query, endpoint, http_status, result_total, result_items, response_sha256, response_body, resolved_sku, outcome, tier, title_agreement, rule_version, observed_at)
    values ($1, 'gtin13', 'tesco', $2, $3, '{"table":"tesco_apify_provider_evidence","field":"raw_item.gtin","tesco_name":"Heinz Cream Of Tomato Soup 400G","tesco_brand":"HEINZ"}',
    $4, 'sku_found_by_gtin_search', $1, $5, 200, 1, '[]', $6, $7, $8, 'identity_consistent', 'strong', 1, 'barcode-v5', now() - interval '2 hours')`,
    [GTIN, TSKU, T, store, `${ep}?q=${GTIN}`, createHash('sha256').update(body).digest('hex'), body, sku]);
}
const approve = (a: string, b: string, sa: string, sb: string, o: { gtin?: string; model?: string; policy?: string } = {}) => db.query<{ id: string }>(
  `select public.record_machine_pair_approval($1, $2, $3, $4, $5, $6, '{"identity":"brand_pack_variant"}'::jsonb, 'Barcode-exact machine approval (test).', $7::jsonb) as id`,
  [o.policy ?? POLICY, a, b, sa, sb, o.gtin ?? GTIN, o.model ?? '{}']);
const asService = async <R,>(f: () => Promise<R>) => { await db.exec('set role service_role'); try { return await f(); } finally { await db.exec('reset role'); } };
const status = async () => (await db.query<{ status: string; reviewer: string }>(`select status, reviewer from public.current_pair_review_status()`)).rows;

beforeEach(async () => {
  db = await PGlite.create();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    create table public.store_products (id uuid primary key, product_id uuid, store text, store_sku text, store_url text, store_product_name text);
    create table public.tesco_direct_collection_pages (id uuid primary key default gen_random_uuid(), requested_url text, final_url text,
      outcome text, http_status int, body_sha256 text, parsed jsonb, created_at timestamptz default now());`);
  for (const m of ['20261011113227_retailer_identity_responses', '20261103141000_offer_comparison_review_ledger', '20261118120000_durable_pair_approvals',
    '20261121090000_retailer_barcode_observations', '20261122090000_machine_pair_approvals', '20261123120000_pair_status_performance', '20261126090000_barcode_review_acceptances']) await db.exec(readFileSync(`supabase/migrations/${m}.sql`, 'utf8'));
  await db.exec(`insert into public.store_products values
    ('${T}', '${P}', 'tesco', '${TSKU}', '${TURL}', 'Heinz Cream Of Tomato Soup 400G'),
    ('${S}', '${P}', 'supervalu', '${SSKU}', '${SURL}', 'Heinz Cream of Tomato Soup (400 g)'),
    ('${D}', '${P}', 'dunnes', '${DSKU}', '${DURL}', 'Heinz Cream Of Tomato Soup 400g');`);
});
afterEach(async () => { await db.close(); });

const applyBrandKey = () => db.exec(readFileSync('supabase/migrations/20261212090000_machine_approval_brand_key.sql', 'utf8'));
const pairCount = async () => (await db.query(`select 1 from public.retailer_offer_pair_reviews`)).rows.length;

describe('machine approval brand key (20261212090000)', () => {
  it('BEFORE the migration the same-brand spelling pair is refused (the 6 Dec defect)', async () => {
    await association('supervalu');
    await expect(asService(async () => approve(T, S, await page({ brand: 'COLMANS' }), await response('supervalu', { identity: { brand: "Colman's" } }))))
      .rejects.toThrow(/brand contradiction/);
  });

  it.each([['COLMANS', "Colman's"], ['ABRA KEBABRA', 'Abrakebabra'], ['NESCAFE', 'Nescafé'], ["ROWNTREE'S", 'Rowntrees']])(
    'approves brands that differ only by apostrophe, spacing, case or accent: %s vs %s', async (tesco, other) => {
      await applyBrandKey();
      await association('supervalu');
      await asService(async () => approve(T, S, await page({ brand: tesco }), await response('supervalu', { identity: { brand: other } })));
      expect(await pairCount()).toBe(1);
      expect(await status()).toEqual([{ status: 'active', reviewer: `machine:${POLICY}` }]);
    });

  it('still refuses different brands and sub-brands (Azera vs Nescafe, Kerry vs Kerrygold, Batchelors vs Heinz)', async () => {
    await applyBrandKey();
    await association('supervalu');
    for (const [tesco, other] of [['NESCAFE', 'Azera'], ['Kerrygold', 'Kerry'], ['HEINZ', 'Batchelors']]) {
      await expect(asService(async () => approve(T, S, await page({ brand: tesco }), await response('supervalu', { identity: { brand: other } }))))
        .rejects.toThrow(/brand contradiction/);
    }
    expect(await pairCount()).toBe(0);
  });

  it('keeps the existing prefix rule (Heinz vs Heinz Foods) and existing approvals unchanged', async () => {
    await association('supervalu');
    const id = (await asService(async () => approve(T, S, await page({ brand: 'Heinz' }), await response('supervalu', { identity: { brand: 'Heinz Foods' } })))).rows[0].id;
    const before = (await db.query(`select left_identity, right_identity from public.retailer_offer_pair_reviews where id = $1`, [id])).rows[0];
    const statusBefore = await status();
    await applyBrandKey();
    expect((await db.query(`select left_identity, right_identity from public.retailer_offer_pair_reviews where id = $1`, [id])).rows[0]).toEqual(before);
    expect(await status()).toEqual(statusBefore);
    expect(statusBefore).toEqual([{ status: 'active', reviewer: `machine:${POLICY}` }]);
  });

  it('brand_key is service_role only and empty brands never match', async () => {
    await applyBrandKey();
    const g = (await db.query<{ a: boolean; s: boolean; k: string }>(`select has_function_privilege('anon', 'public.brand_key(text)', 'execute') a,
      has_function_privilege('service_role', 'public.brand_key(text)', 'execute') s, public.brand_key('  ''  ') k`)).rows[0];
    expect(g).toEqual({ a: false, s: true, k: '' });
  });
});
