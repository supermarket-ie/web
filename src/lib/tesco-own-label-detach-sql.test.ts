// detach_tesco_own_label_offer (migration 20261212100000) on the real barcode / repair / onboarding / detach migrations.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';

const P = '7f000000-0000-0000-0000-0000000000c1';
const T = '7f000000-0000-0000-0000-0000000000a1', S = '7f000000-0000-0000-0000-0000000000b1';
const E = '7f000000-0000-0000-0000-0000000000e1', D = '7f000000-0000-0000-0000-0000000000d1';
let db: PGlite;
const OWN = JSON.stringify({ name: 'Tesco Smoked Paprika 48G', brand_name: 'TESCO', gtin: '05000436612345' });
const raw = (o: Record<string, unknown> = {}) => JSON.stringify({ name: 'Pringles Sour Cream & Onion Crisps 165G', brand_name: 'Pringles', gtin: '05053990101863', ...o });
const evidence = (id: string, offer: string, sku: string, r: string, age = '1 hour') =>
  db.exec(`insert into public.tesco_apify_provider_evidence(id, store_product_id, sku, raw_item, captured_at) values ('${id}', '${offer}', '${sku}', '${r}'::jsonb, now() - interval '${age}')`);
const asService = async <R,>(f: () => Promise<R>) => { await db.exec('set role service_role'); try { return await f(); } finally { await db.exec('reset role'); } };

beforeEach(async () => {
  db = await PGlite.create();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    create table public.products (id uuid primary key default gen_random_uuid(), canonical_name text not null, category text not null, default_unit text, default_quantity text, brand text);
    create table public.store_products (id uuid primary key default gen_random_uuid(), product_id uuid references public.products(id), store text, store_sku text, store_url text,
      store_product_name text, brand text, is_own_brand boolean, url_status text, gtin text);
    create table public.scrape_runs (id uuid primary key default gen_random_uuid(), run_id text, store text, started_at timestamptz, finished_at timestamptz, target_count int,
      attempted_count int, fetched int, extracted int, inserted int, unchanged_count int, failed int, retrieval_method text, threshold_pct numeric, status text);
    create table public.tesco_direct_collection_pages (id uuid primary key default gen_random_uuid(), requested_url text, final_url text,
      outcome text, http_status int, body_sha256 text, parsed jsonb, created_at timestamptz default now());
    -- Minimal stub of the production provider-evidence table (columns the detach function reads).
    create table public.tesco_apify_provider_evidence (id uuid primary key default gen_random_uuid(), store_product_id uuid, sku text, raw_item jsonb, captured_at timestamptz not null default now());`);
  for (const m of ['20261011113227_retailer_identity_responses', '20261103141000_offer_comparison_review_ledger', '20261118120000_durable_pair_approvals',
    '20261121090000_retailer_barcode_observations', '20261122090000_machine_pair_approvals', '20261123090000_barcode_catalogue_repairs', '20261124090000_barcode_tesco_onboarding',
    '20261124120000_barcode_tesco_onboarding_category', '20261124130000_tesco_mismatch_detach', '20261212100000_tesco_own_label_detach'])
    await db.exec(readFileSync(`supabase/migrations/${m}.sql`, 'utf8'));
  await db.exec(`insert into public.products(id, canonical_name, brand, category) values ('${P}', 'Paprika Smoked', 'Schwartz', 'Seasoning');
    insert into public.store_products(id, product_id, store, store_sku, store_url, url_status, store_product_name, brand) values
      ('${T}', '${P}', 'tesco', '255770365', 'https://www.tesco.ie/shop/en-IE/products/255770365', 'resolved', 'Tesco Smoked Paprika 48G', 'TESCO'),
      ('${S}', '${P}', 'supervalu', '1017371000', 'u', 'resolved', 'Schwartz Paprika Smoked Jar (40 g)', null),
      ('${D}', '${P}', 'dunnes', '100200300', 'u', 'resolved', 'Schwartz Smoked Paprika 40g', null);`);
  await evidence(E, T, '255770365', OWN);
});
afterEach(async () => { await db.close(); });

const own = (offer = T, ev = E, category: string | null = 'Seasoning', policy = 'tesco-detach-own-label-v1') => db.query<{ id: string }>(
  `select public.detach_tesco_own_label_offer($4, $1, $2, $3, '{"classification":"tesco_association"}'::jsonb,
    'Own-label Tesco Smoked Paprika 48g is not the branded Schwartz 40g product (test reason).') id`, [offer, ev, category, policy]);
describe('detach_tesco_own_label_offer', () => {
  it('moves ONLY the own-label Tesco offer onto its own record named from its page; peers and history stay; ledger row written', async () => {
    await db.exec(`create table if not exists public.price_observations (id serial primary key, store_product_id uuid, price numeric);
      insert into public.price_observations(store_product_id, price) values ('${T}', 1.99)`);
    const n = (await asService(() => own())).rows[0].id;
    expect((await db.query<Record<string, unknown>>(`select canonical_name, brand, category from public.products where id = $1`, [n])).rows[0])
      .toEqual({ canonical_name: 'Tesco Smoked Paprika 48G', brand: 'TESCO', category: 'Seasoning' });
    const rows = (await db.query<{ id: string; product_id: string }>(`select id, product_id from public.store_products order by id`)).rows;
    expect(rows.find(r => r.id === T)!.product_id).toBe(n);
    expect(rows.filter(r => r.id !== T).every(r => r.product_id === P)).toBe(true);
    expect((await db.query(`select 1 from public.price_observations where store_product_id = $1`, [T])).rows).toHaveLength(1);
    const r = (await db.query<Record<string, unknown>>(`select kind, policy_version, from_product_id, to_product_id from public.catalogue_repairs where tesco_offer_id = $1`, [T])).rows;
    expect(r).toEqual([{ kind: 'detach_tesco_own_label', policy_version: 'tesco-detach-own-label-v1', from_product_id: P, to_product_id: n }]);
  });
  it('refuses a BRANDED Tesco offer (that stays on tesco-detach-v1), and the old function still refuses own-label', async () => {
    await evidence('7f000000-0000-0000-0000-0000000000e2', T, '255770365', raw({ name: 'Schwartz Smoked Paprika 40g', brand_name: 'Schwartz' }));
    await expect(asService(() => own(T, '7f000000-0000-0000-0000-0000000000e2'))).rejects.toThrow(/not a Tesco own-label offer/);
    await expect(asService(() => db.query(`select public.detach_tesco_offer('tesco-detach-v1', $1, $2, 'Seasoning', '{}'::jsonb, 'Old policy must still refuse own-label offers here (test).')`, [T, E])))
      .rejects.toThrow(/own-label/);
  });
  it('refuses without branded Dunnes AND SuperValu offers, or when a peer is own-label', async () => {
    await db.exec(`update public.store_products set product_id = null where id = '${D}'`);
    await expect(asService(() => own())).rejects.toThrow(/no branded Dunnes and SuperValu/);
    await db.exec(`update public.store_products set product_id = '${P}', store_product_name = 'Dunnes Stores Smoked Paprika 45g' where id = '${D}'`);
    await expect(asService(() => own())).rejects.toThrow(/branded Dunnes and SuperValu|own-label peer/);
  });
  it('refuses with a positive pair decision, old or unbound evidence, an unknown policy or no category', async () => {
    await expect(asService(() => own(T, E, 'Seasoning', 'tesco-detach-v1'))).rejects.toThrow(/unknown own-label detach policy/);
    await expect(asService(() => own(T, E, null))).rejects.toThrow(/catalogue category/);
    await evidence('7f000000-0000-0000-0000-0000000000e3', T, '255770365', OWN, '40 days');
    await expect(asService(() => own(T, '7f000000-0000-0000-0000-0000000000e3'))).rejects.toThrow(/too old/);
    await evidence('7f000000-0000-0000-0000-0000000000e4', S, '1017371000', OWN);
    await expect(asService(() => own(T, '7f000000-0000-0000-0000-0000000000e4'))).rejects.toThrow(/not bound/);
    await db.exec(`alter table public.retailer_offer_pair_reviews disable trigger user;
      alter table public.retailer_offer_pair_reviews drop constraint positive_decision_has_both_sources; -- fixture only
      insert into public.retailer_offer_pair_reviews(left_offer_id, right_offer_id, classification, rationale, reviewer) values ('${T}', '${S}', 'exact_product', 'Owner review of the captured evidence (fixture).', 'owner');
      alter table public.retailer_offer_pair_reviews enable trigger user;`);
    await expect(asService(() => own())).rejects.toThrow(/positive pair decision/);
    expect((await db.query(`select 1 from public.catalogue_repairs`)).rows).toHaveLength(0);
  });
  it('browser roles cannot call it', async () => {
    const sig = 'public.detach_tesco_own_label_offer(text,uuid,uuid,text,jsonb,text)';
    const r = (await db.query<{ a: boolean; u: boolean; s: boolean }>(`select has_function_privilege('anon', '${sig}', 'execute') a,
      has_function_privilege('authenticated', '${sig}', 'execute') u, has_function_privilege('service_role', '${sig}', 'execute') s`)).rows[0];
    expect(r).toEqual({ a: false, u: false, s: true });
  });
});
