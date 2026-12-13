// Duplicate retailer offer retirement (migration 20261213090000, policy retailer-duplicate-retire-v1), against the REAL
// Dunnes/SuperValu price writer (finalize_store_scrape_product), refresh selector, trusted_retailer_offers / latest_prices,
// the Dunnes discovery upsert, the barcode evidence ledger and the pair-status functions. Duplicates are seeded BEFORE
// the migration (grandfathered), as in production.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
const POLICY = 'retailer-duplicate-retire-v1';
const REASON = 'Fixture: barcode resolves this SKU from the keeper record; the duplicate copy is on a generic record.';
const U = (k: string) => `00000000-0000-0000-0000-${k.padStart(12, '0')}`;
const P = { K: U('a1'), W: U('a2'), X: U('a3') };
// Keeper record K: Tesco tK + SuperValu sK + Dunnes dK. Wrong record W: Tesco tW + SuperValu sW (same SKU as sK) +
// Dunnes dW (same SKU as dK). Tesco duplicate: tK2 on X with tK's SKU.
const O = { tK: U('b1'), sK: U('b2'), dK: U('b3'), tW: U('b4'), sW: U('b5'), dW: U('b6'), tK2: U('b7'), dX: U('b8') };
const SV_SKU = '1457073000', DN_SKU = '100200789', T_SKU = '289879442', T_SKU_W = '315859809';
const migrations = (names: string[]) => names.map(n => readFileSync(`supabase/migrations/${n}.sql`, 'utf8'));
async function setup() {
  const db = await PGlite.create();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create table public.products (id uuid primary key, canonical_name text, category text);
    create table public.store_products (id uuid primary key default gen_random_uuid(), product_id uuid references public.products(id), store text, store_sku text,
      store_url text, store_product_name text, brand text, is_own_brand boolean, url_status text default 'resolved', url_last_checked_at timestamptz,
      url_last_error text, gtin text, unique (product_id, store));
    create table public.tesco_direct_collection_pages (id uuid primary key default gen_random_uuid(), requested_url text, final_url text,
      outcome text, http_status int, body_sha256 text, parsed jsonb, created_at timestamptz default now());
    create table public.scrape_runs (id uuid primary key default gen_random_uuid(), status text default 'running', attempted_count int default 0,
      target_count int default 0, fetched int default 0, extracted int default 0, inserted int default 0, unchanged_count int default 0, failed int default 0,
      threshold_pct numeric, started_at timestamptz default now(), finished_at timestamptz, duration_seconds int, coverage_pct numeric,
      threshold_breached boolean, error_summary text, retrieval_method text);
    create table public.scrape_product_receipts (run_id uuid, store_product_id uuid references public.store_products(id) on delete cascade, outcome text,
      created_at timestamptz default now(), unique (run_id, store_product_id));
    create table public.scrape_failures (id uuid primary key default gen_random_uuid(), run_id uuid, store_product_id uuid, store text, failure_stage text,
      failure_reason text, store_url text, canonical_name text, is_retryable boolean, consecutive_failures int, raw_error text,
      created_at timestamptz default now(), unique (run_id, store_product_id, failure_reason));
    create table public.price_observations (id uuid primary key default gen_random_uuid(), store_product_id uuid references public.store_products(id) on delete cascade,
      price numeric, was_price numeric, on_promotion boolean default false, observed_at timestamptz default now());
    create table public.list_items (canonical_name text, quantity int, observed_at timestamptz);
    create table public.dunnes_discovery_receipts (run_id uuid, product_id uuid, outcome text, candidate_store_sku text, candidate_store_product_name text,
      candidate_store_url text, observed_price numeric, confidence_score numeric, pack_ratio numeric, reason text, unique (run_id, product_id));
    create table public.store_product_alternative_candidates (product_id uuid, store text, candidate_store_sku text, candidate_store_product_name text,
      candidate_store_url text, relationship_type text, confidence_score numeric, observed_price numeric, pack_ratio numeric, source text, status text,
      reason text, last_seen_at timestamptz, unique (product_id, store, candidate_store_sku));
    create table public.tesco_first_price_approvals (id uuid primary key default gen_random_uuid(), store_product_id uuid, consumed_at timestamptz,
      revoked_at timestamptz, expires_at timestamptz);
    grant usage on schema public to service_role; grant all on all tables in schema public to service_role;`);
  for (const sql of migrations(['20261011113227_retailer_identity_responses', '20261103141000_offer_comparison_review_ledger', '20261118120000_durable_pair_approvals',
    '20261121090000_retailer_barcode_observations', '20261122090000_machine_pair_approvals', '20260822100000_add_price_observation_source',
    '20260823130000_trusted_retailer_offers', '20260910095542_improve_supervalu_refresh_recovery', '20260822220400_guard_inactive_dunnes_discovery_runs'])) await db.exec(sql);
  await db.exec(`insert into public.products values ('${P.K}', 'Airwick Pure Cherry Blossom Aerosol 250ml', 'Household'),
      ('${P.W}', 'Air Freshener Spray', 'Household'), ('${P.X}', 'Air Freshener 250ml', 'Household');
    insert into public.store_products(id, product_id, store, store_sku, store_url, store_product_name) values
      ('${O.tK}', '${P.K}', 'tesco', '${T_SKU}', 'https://www.tesco.ie/shop/en-IE/products/${T_SKU}', 'Air Wick Pure Aerosol Cherry Blossom'),
      ('${O.sK}', '${P.K}', 'supervalu', '${SV_SKU}', 'https://shop.supervalu.ie/sm/delivery/rsid/5550/product/x-id-${SV_SKU}', 'Airwick Pure Cherry Blossom Aerosol (250 ml)'),
      ('${O.dK}', '${P.K}', 'dunnes', '${DN_SKU}', 'https://www.dunnesstoresgrocery.com/sm/delivery/rsid/258/product/details/x/${DN_SKU}', 'Airwick Pure Cherry Blossom 250ml'),
      ('${O.tW}', '${P.W}', 'tesco', '${T_SKU_W}', 'https://www.tesco.ie/shop/en-IE/products/${T_SKU_W}', 'Air Freshener Spray'),
      ('${O.sW}', '${P.W}', 'supervalu', '${SV_SKU}', 'https://shop.supervalu.ie/sm/delivery/rsid/5550/product/x-id-${SV_SKU}', 'Airwick Pure Cherry Blossom Aerosol (250 ml)'),
      ('${O.dW}', '${P.W}', 'dunnes', '${DN_SKU}', 'https://www.dunnesstoresgrocery.com/sm/delivery/rsid/258/product/details/x/${DN_SKU}', 'Airwick Pure Cherry Blossom 250ml'),
      ('${O.tK2}', '${P.X}', 'tesco', '299999999', 'https://www.tesco.ie/shop/en-IE/products/299999999', 'Air Freshener'),
      ('${O.dX}', '${P.X}', 'dunnes', '100999001', 'https://www.dunnesstoresgrocery.com/sm/delivery/rsid/258/product/details/x/100999001', 'Glade Aerosol 250ml');
    insert into public.price_observations(store_product_id, price, observed_at, source)
      select id, 3.5, now() - interval '1 day', case store when 'tesco' then 'tesco_direct' when 'dunnes' then 'dunnes_direct' else 'supervalu_direct' end
      from public.store_products;
    insert into public.price_observations(store_product_id, price, observed_at, source) select id, 3.25, now() - interval '30 days', 'supervalu_direct' from public.store_products;`);
  for (const sql of migrations(['20261213090000_retailer_offer_retirement'])) await db.exec(sql);
  return db;
}
let seq = 0;
async function observe(db: PGlite, o: { origin: string; originSku: string; store: 'dunnes' | 'supervalu'; sku: string | null; tier?: 'strong' | 'review' | null;
  outcome?: string; gtin?: string; daysAgo?: number }) {
  const gtin = o.gtin ?? '5011417566725', body = `{"items":[],"n":${seq++}}`;
  const tier = o.outcome === 'not_found' ? null : (o.tier ?? 'strong');
  const endpoint = o.store === 'dunnes' ? 'https://storefrontgateway.dunnesstoresgrocery.com/api/stores/258/search?q=' : 'https://storefrontgateway.supervalu.ie/api/stores/5550/search?q=';
  return (await db.query<{ id: string }>(`insert into public.retailer_barcode_observations(gtin, gtin_kind, gtin_origin_store, gtin_origin_sku, gtin_origin_store_product_id,
      gtin_origin_evidence, store, evidence_kind, query, endpoint, http_status, result_total, result_items, response_sha256, response_body, resolved_sku, outcome, tier,
      review_reasons, rule_version, observed_at)
    values ($1, 'gtin13', 'tesco', $2, $3, '{"table":"tesco_apify_provider_evidence","field":"raw_item.gtin","tesco_name":"Air Wick","tesco_brand":"AIR WICK"}', $4,
      'sku_found_by_gtin_search', $1, $5, 200, 1, '[]', $6, $7, $8, $9, $10, $11, 'barcode-v5', now() - make_interval(days => $12)) returning id`,
    [gtin, o.originSku, o.origin, o.store, endpoint + gtin, createHash('sha256').update(body).digest('hex'), body, o.sku, o.outcome ?? 'identity_consistent', tier,
      JSON.stringify(tier === 'review' ? ['extra_words:x|'] : []), o.daysAgo ?? 1])).rows[0].id;
}
const asService = async <T,>(db: PGlite, fn: () => Promise<T>) => { await db.exec('set role service_role'); try { return await fn(); } finally { await db.exec('reset role'); } };
const retire = (db: PGlite, keep: string, dup: string, obs: string) => asService(db, async () =>
  (await db.query<{ id: string }>(`select public.retire_duplicate_retailer_offer($1, $2, $3, $4, '{"fixture":true}'::jsonb, $5) as id`,
    [POLICY, keep, dup, obs, REASON])).rows[0].id);
const row = async (db: PGlite, id: string) => (await db.query<{ url_status: string; store_sku: string | null; product_id: string }>(
  'select url_status, store_sku, product_id from public.store_products where id = $1', [id])).rows[0];
const prices = async (db: PGlite, id: string) => (await db.query<{ n: number }>('select count(*)::int n from public.price_observations where store_product_id = $1', [id])).rows[0].n;
// Seed-only edits that bypass triggers (as pre-migration production data would): set rows' SKUs.
const seedSkus = (db: PGlite, skus: Record<string, string>) => db.exec(`set session_replication_role = replica;
  ${Object.entries(skus).map(([id, sku]) => `update public.store_products set store_sku = '${sku}' where id = '${id}';`).join('\n')}
  set session_replication_role = origin;`);
const svObs = (db: PGlite, extra: Partial<Parameters<typeof observe>[1]> = {}) => observe(db, { origin: O.tK, originSku: T_SKU, store: 'supervalu', sku: SV_SKU, ...extra });
describe('duplicate retailer offer retirement', { timeout: 60_000 }, () => {
  it('retires the wrong SuperValu copy: history kept, excluded from current prices and refresh, ledgered', async () => {
    const db = await setup();
    const before = await prices(db, O.sW);
    const ev = await retire(db, O.sK, O.sW, await svObs(db));
    expect(await row(db, O.sW)).toEqual({ url_status: 'retired', store_sku: null, product_id: null });
    expect(await row(db, O.sK)).toMatchObject({ url_status: 'resolved', store_sku: SV_SKU });
    expect(await prices(db, O.sW)).toBe(before);
    const lp = (await db.query<{ store_product_id: string }>(`select store_product_id from public.latest_prices where store = 'supervalu'`)).rows.map(r => r.store_product_id);
    expect(lp).toContain(O.sK); expect(lp).not.toContain(O.sW);
    const sel = (await asService(db, () => db.query<{ id: string }>(`select store_product_id as id from public.select_store_products_for_refresh('supervalu', 100, false, null)`))).rows.map(r => r.id);
    expect(sel).toContain(O.sK); expect(sel).not.toContain(O.sW);
    const e = (await db.query<{ sku: string; keeper_offer_id: string; before_state: { offer: { store_sku: string }; price_observations: number } }>(
      'select sku, keeper_offer_id, before_state from public.retailer_offer_retirement_events where id = $1', [ev])).rows[0];
    expect(e.sku).toBe(SV_SKU); expect(e.keeper_offer_id).toBe(O.sK);
    expect(e.before_state.offer.store_sku).toBe(SV_SKU); expect(e.before_state.price_observations).toBe(before);
    // The keeper is now the only holder of the SKU (the count every shared-SKU guard uses).
    expect((await db.query<{ n: number }>(`select count(*)::int n from public.store_products where store = 'supervalu' and store_sku = $1`, [SV_SKU])).rows[0].n).toBe(1);
  });
  it('price writers cannot write to, re-resolve, update or delete a retired copy; the keeper still prices', async () => {
    const db = await setup();
    await retire(db, O.sK, O.sW, await svObs(db));
    await retire(db, O.dK, O.dW, await observe(db, { origin: O.tK, originSku: T_SKU, store: 'dunnes', sku: DN_SKU }));
    const run = (await db.query<{ id: string }>(`insert into public.scrape_runs(target_count) values (10) returning id`)).rows[0].id;
    const fin = (id: string, store: string, sku: string) => asService(db, () => db.query(`select public.finalize_store_scrape_product($1, $2, $3, true, 2.99, null, null, false, null, $4, null)`, [run, store, id, sku]));
    await expect(fin(O.sW, 'supervalu', SV_SKU)).rejects.toThrow(/retired retailer offer .* cannot receive prices/);
    await expect(fin(O.dW, 'dunnes', DN_SKU)).rejects.toThrow(/cannot receive prices/);
    expect((await db.query<{ n: number }>('select count(*)::int n from public.scrape_product_receipts where store_product_id in ($1, $2)', [O.sW, O.dW])).rows[0].n).toBe(0);
    await fin(O.sK, 'supervalu', SV_SKU); await fin(O.dK, 'dunnes', DN_SKU);
    expect(await prices(db, O.sK)).toBe(3);
    // Dunnes discovery upsert (ON CONFLICT (product_id, store)) on the wrong record never touches the retired row: the
    // record's slot is free, so its CORRECT Dunnes offer is created as a new row.
    await asService(db, () => db.query(`select public.finalize_dunnes_discovery_product($1, $2, 'exact', 'Air Freshener Spray', '100777777', 'Some Spray 250ml',
      'https://www.dunnesstoresgrocery.com/x', 1.5)`, [run, P.W]));
    expect(await row(db, O.dW)).toEqual({ url_status: 'retired', store_sku: null, product_id: null });
    expect((await db.query<{ store_sku: string; url_status: string }>(`select store_sku, url_status from public.store_products where product_id = $1 and store = 'dunnes'`, [P.W])).rows)
      .toEqual([{ store_sku: '100777777', url_status: 'resolved' }]);
    await expect(asService(db, () => db.query(`update public.store_products set url_status = 'resolved', store_sku = $2 where id = $1`, [O.sW, SV_SKU]))).rejects.toThrow(/is retired/);
    await expect(asService(db, () => db.query(`update public.store_products set url_last_checked_at = now() where id = $1`, [O.sW]))).rejects.toThrow(/is retired/);
    await expect(asService(db, () => db.query(`delete from public.store_products where id = $1`, [O.sW]))).rejects.toThrow(/never deleted/);
    await expect(asService(db, () => db.query(`update public.store_products set url_status = 'retired' where id = $1`, [O.tW]))).rejects.toThrow(/only by retire_duplicate_retailer_offer/);
  });
  it('refuses NEW duplicates but leaves grandfathered rows writable', async () => {
    const db = await setup();
    await expect(asService(db, () => db.query(`insert into public.store_products(product_id, store, store_sku) values ($1, 'supervalu', $2)`, [P.X, SV_SKU])))
      .rejects.toThrow(/already held by another offer/);
    await asService(db, () => db.query(`insert into public.store_products(product_id, store, store_sku) values ($1, 'supervalu', '1013860000')`, [P.X]));
    await expect(asService(db, () => db.query(`update public.store_products set store_sku = $2 where id = $1`, [O.dX, DN_SKU]))).rejects.toThrow(/already held by another offer/);
    // A grandfathered duplicate keeps working with the existing price writer until it is repaired (SKU unchanged).
    const run = (await db.query<{ id: string }>(`insert into public.scrape_runs(target_count) values (10) returning id`)).rows[0].id;
    await asService(db, () => db.query(`select public.finalize_store_scrape_product($1, 'supervalu', $2, true, 2.99, null, null, false, null, $3, null)`, [run, O.sW, SV_SKU]));
    expect(await prices(db, O.sW)).toBe(3);
  });
  it('refuses ambiguous or unsupported retirements', async () => {
    const db = await setup();
    const must = async (p: Promise<unknown>, re: RegExp) => expect(p).rejects.toThrow(re);
    await must(retire(db, O.sK, O.sW, await svObs(db, { tier: 'review' })), /strong-tier/);
    await must(retire(db, O.sK, O.sW, await svObs(db, { daysAgo: 15, gtin: '5011417566732' })), /14-day window/);
    const older = await svObs(db, { gtin: '5011417566749', daysAgo: 2 }); await svObs(db, { gtin: '5011417566749', daysAgo: 1, outcome: 'not_found', sku: null });
    await must(retire(db, O.sK, O.sW, older), /supersedes/);
    await must(retire(db, O.sW, O.sK, await svObs(db, { gtin: '5011417566756' })), /not an active Tesco offer on the keeper record/);
    await must(retire(db, O.sK, O.dW, await svObs(db, { gtin: '5011417566763' })), /same retailer/);
    await must(retire(db, O.sK, O.sK, await svObs(db, { gtin: '5011417566770' })), /two offers/);
    // The Tesco origin's own SKU is shared (tK and tK2) -> refused until the Tesco duplicate is repaired.
    await seedSkus(db, { [O.tK2]: T_SKU });
    await must(retire(db, O.dK, O.dW, await observe(db, { origin: O.tK, originSku: T_SKU, store: 'dunnes', sku: DN_SKU, gtin: '5011417566787' })), /Tesco SKU is shared/);
    await seedSkus(db, { [O.tK2]: '299999999' });
    // The duplicate's record ALSO has current barcode support for the SKU (from its own Tesco offer).
    const k = await svObs(db, { gtin: '5011417566794' });
    await observe(db, { origin: O.tW, originSku: T_SKU_W, store: 'supervalu', sku: SV_SKU, gtin: '5011417566800' });
    await must(retire(db, O.sK, O.sW, k), /duplicate record also has barcode support/);
  });
  it('refuses when a positive pair decision involves the duplicate', async () => {
    const db = await setup();
    await db.exec(`set session_replication_role = replica;
      insert into public.retailer_offer_pair_reviews(left_offer_id, right_offer_id, classification, left_source_kind, left_source_id, left_source_hash, left_captured_at,
        right_source_kind, right_source_id, right_source_hash, right_captured_at, rationale, reviewer, checked_attributes, reviewed_at)
      values ('${O.tW}', '${O.sW}', 'exact_product', 'tesco_page', gen_random_uuid(), '${'a'.repeat(64)}', now(), 'retailer_response', gen_random_uuid(), '${'b'.repeat(64)}', now(),
        'Fixture positive review.', 'owner', '["brand","product_name","pack_size"]', now());
      set session_replication_role = origin;`);
    await expect(retire(db, O.sK, O.sW, await svObs(db))).rejects.toThrow(/positive pair decision/);
  });
  it('retires a Tesco duplicate only when its GTIN resolves onto the keeper record', async () => {
    const db = await setup();
    await seedSkus(db, { [O.tK2]: T_SKU });
    // The resolved Dunnes/SuperValu SKU is itself duplicated (dW, sW): the keeper is not uniquely established.
    await expect(retire(db, O.tK, O.tK2, await observe(db, { origin: O.tK, originSku: T_SKU, store: 'dunnes', sku: DN_SKU }))).rejects.toThrow(/uniquely on the keeper record/);
    await expect(retire(db, O.tK, O.tK2, await observe(db, { origin: O.tK, originSku: T_SKU, store: 'supervalu', sku: SV_SKU, gtin: '5011417566817' })))
      .rejects.toThrow(/uniquely on the keeper record/);
    // Only the Tesco SKU duplicated.
    const db2 = await setup();
    await seedSkus(db2, { [O.tK2]: T_SKU, [O.sW]: '1900000001', [O.dW]: '100900001' });
    const ok = await observe(db2, { origin: O.tK, originSku: T_SKU, store: 'supervalu', sku: SV_SKU, gtin: '5011417566848' });
    await db2.exec(`insert into public.tesco_first_price_approvals(store_product_id, expires_at) values ('${O.tK2}', now() + interval '1 day')`);
    await expect(retire(db2, O.tK, O.tK2, ok)).rejects.toThrow(/live first-price approval/);
    await db2.exec(`update public.tesco_first_price_approvals set revoked_at = now()`);
    await retire(db2, O.tK, O.tK2, ok);
    expect(await row(db2, O.tK2)).toEqual({ url_status: 'retired', store_sku: null, product_id: null });
    // A Tesco duplicate whose GTIN also lands on its own record is ambiguous.
    const db3 = await setup();
    await seedSkus(db3, { [O.tK2]: T_SKU, [O.sW]: '1900000001', [O.dW]: '100900001' });
    const keep = await observe(db3, { origin: O.tK, originSku: T_SKU, store: 'supervalu', sku: SV_SKU, gtin: '5011417566855' });
    await observe(db3, { origin: O.tK2, originSku: T_SKU, store: 'dunnes', sku: '100999001', gtin: '5011417566855' });
    await expect(retire(db3, O.tK, O.tK2, keep)).rejects.toThrow(/duplicate record also has barcode support/);
  });
  it('rolls back exactly once; the ledger is append-only', async () => {
    const db = await setup();
    const ev = await retire(db, O.sK, O.sW, await svObs(db));
    const restore = () => asService(db, () => db.query<{ id: string }>('select public.restore_retired_retailer_offer($1, $2) as id', [ev, REASON]));
    // While the wrong record holds a NEW SuperValu offer, restore is refused (one offer per record and retailer).
    const fresh = (await asService(db, () => db.query<{ id: string }>(`insert into public.store_products(product_id, store, store_sku) values ($1, 'supervalu', '1666666666') returning id`, [P.W]))).rows[0].id;
    await expect(restore()).rejects.toThrow(/another supervalu offer/);
    await db.query(`delete from public.store_products where id = $1`, [fresh]);
    await restore();
    expect(await row(db, O.sW)).toEqual({ url_status: 'resolved', store_sku: SV_SKU, product_id: P.W });
    expect(await prices(db, O.sW)).toBe(2);
    await expect(restore()).rejects.toThrow(/already restored/);
    await expect(asService(db, () => db.query(`update public.retailer_offer_retirement_events set reason = $2 where id = $1`, [ev, REASON]))).rejects.toThrow();
    await expect(db.query(`delete from public.retailer_offer_retirement_events where id = $1`, [ev])).rejects.toThrow(/append-only/);
    await expect(asService(db, () => db.query(`insert into public.retailer_offer_retirement_events(event, policy_version, offer_id, store, sku, offer_product_id,
      retire_event_id, before_state, checks, reason) values ('restore', $1, $2, 'supervalu', $3, $4, $5, '{}', '{}', $6)`, [POLICY, O.sW, SV_SKU, P.W, ev, REASON]))).rejects.toThrow();
  });
  it('anon and authenticated cannot retire or restore', async () => {
    const db = await setup();
    const obs = await svObs(db);
    for (const role of ['anon', 'authenticated']) {
      await db.exec(`set role ${role}`);
      await expect(db.query(`select public.retire_duplicate_retailer_offer($1, $2, $3, $4, '{}'::jsonb, $5)`, [POLICY, O.sK, O.sW, obs, REASON])).rejects.toThrow(/permission denied/);
      await db.exec('reset role');
    }
  });
  it('backfills exactly one owner per active SKU (grandfathered duplicates included); service_role cannot write owners', async () => {
    const db = await setup();
    const owners = (await db.query<{ store: string; sku: string; offer_id: string }>('select store, sku, offer_id from public.retailer_sku_owners order by store, sku')).rows;
    expect(owners.length).toBe(6); // 8 rows; the SuperValu and Dunnes SKUs are each held twice
    expect(owners.find(o => o.sku === SV_SKU)!.offer_id).toBe(O.sK); // lowest id of the grandfathered pair
    await expect(asService(db, () => db.query(`insert into public.retailer_sku_owners(store, sku, offer_id) values ('dunnes', '100000001', $1)`, [O.dX]))).rejects.toThrow(/permission denied/);
  });
  it('a concurrent claimant the up-front check cannot see is still refused by the owner key (race backstop)', async () => {
    const db = await setup();
    // State of a concurrent transaction that has CLAIMED SKU 1999999999 but whose row this transaction's snapshot does
    // not show: an owner row exists, no visible store_products row holds the SKU.
    await db.exec(`insert into public.retailer_sku_owners(store, sku, offer_id) values ('supervalu', '1999999999', '${O.sK}')`);
    await expect(asService(db, () => db.query(`insert into public.store_products(product_id, store, store_sku) values ($1, 'supervalu', '1999999999')`, [P.X])))
      .rejects.toThrow(/already owned by another offer/);
    await expect(asService(db, () => db.query(`update public.store_products set store_sku = '1999999999' where id = $1`, [O.sW]))).rejects.toThrow(/already owned by another offer/);
    expect((await db.query<{ n: number }>(`select count(*)::int n from public.store_products where store_sku = '1999999999'`)).rows[0].n).toBe(0);
    // The same insert succeeds once no claim exists.
    await asService(db, () => db.query(`insert into public.store_products(product_id, store, store_sku) values ($1, 'supervalu', '1888888888')`, [P.X]));
    expect((await db.query<{ n: number }>(`select count(*)::int n from public.retailer_sku_owners where sku = '1888888888'`)).rows[0].n).toBe(1);
  });
  it('ownership moves to the remaining holder when the owner changes SKU or is retired', async () => {
    const db = await setup();
    const owner = async (sku: string) => (await db.query<{ offer_id: string }>('select offer_id from public.retailer_sku_owners where sku = $1', [sku])).rows[0]?.offer_id ?? null;
    await asService(db, () => db.query(`update public.store_products set store_sku = '1777777777' where id = $1`, [O.sK]));
    expect(await owner(SV_SKU)).toBe(O.sW); expect(await owner('1777777777')).toBe(O.sK);
    // Dunnes: owner dK (lowest id) is the keeper; retiring dW leaves dK the owner; the duplicate's SKU never re-enters.
    await retire(db, O.dK, O.dW, await observe(db, { origin: O.tK, originSku: T_SKU, store: 'dunnes', sku: DN_SKU }));
    expect(await owner(DN_SKU)).toBe(O.dK);
  });
  it('freezes the price history of a retired offer: no value, timestamp, re-point or delete changes', async () => {
    const db = await setup();
    await retire(db, O.sK, O.sW, await svObs(db));
    const svc = (sql: string, args: unknown[] = []) => asService(db, () => db.query(sql, args));
    await expect(svc(`update public.price_observations set price = 0.01 where store_product_id = $1`, [O.sW])).rejects.toThrow(/frozen/);
    await expect(svc(`update public.price_observations set observed_at = now() where store_product_id = $1`, [O.sW])).rejects.toThrow(/frozen/);
    await expect(svc(`update public.price_observations set store_product_id = $2 where store_product_id = $1`, [O.sW, O.sK])).rejects.toThrow(/frozen/);
    await expect(svc(`update public.price_observations set store_product_id = $2 where store_product_id = $1`, [O.sK, O.sW])).rejects.toThrow(/cannot receive prices/);
    await expect(svc(`delete from public.price_observations where store_product_id = $1`, [O.sW])).rejects.toThrow(/frozen/);
    expect(await prices(db, O.sW)).toBe(2);
    await svc(`update public.price_observations set price = 3.6 where store_product_id = $1 and price = 3.5`, [O.sK]); // the keeper is unaffected
    expect((await db.query<{ n: number }>(`select count(*)::int n from public.price_observations where store_product_id = $1 and price = 3.6`, [O.sK])).rows[0].n).toBe(1);
  });
});
