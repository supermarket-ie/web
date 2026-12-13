-- Guarded retirement of DUPLICATE retailer offers (policy retailer-duplicate-retire-v1). Owner request 12 Dec 2026;
-- hardened 13 Dec 2026 after owner review (concurrency-safe duplicate prevention, strong tier only, frozen price history).
--
-- Problem: the same retailer SKU sits on more than one store_products row, each on a different canonical record
-- (production 12 Dec: 57 Dunnes, 64 SuperValu, 276 Tesco SKUs; 486 excess rows; 22,285 price observations on them).
-- Every identity guard counts rows per (store, store_sku) and holds a shared SKU, so the CORRECT copy can never be
-- paired, accepted or onboarded. Rows must NOT be deleted: price_observations (and other evidence) cascade on delete.
--
-- Mechanism: one wrong copy at a time is RETIRED, never deleted.
--   * url_status := 'retired'  -> out of trusted_retailer_offers / latest_prices, every coverage view, the refresh
--                                 selectors and every Dunnes / SuperValu / Tesco worker (all select url_status='resolved').
--   * store_sku  := null       -> out of every per-SKU count (current_pair_review_status, accept_barcode_review_association,
--                                 Tesco activation, the TS skuShared / owner loaders), so the keeper is no longer "shared".
--   * product_id := null       -> the wrong record's (product_id, store) slot is freed, so the record can later receive
--                                 its CORRECT offer for that retailer through the existing guarded attach/onboarding paths.
--   * the row, its store_url, name, prices, receipts, evidence and reviews are untouched; the full before-state (incl.
--     the original SKU and record) is kept in the append-only retailer_offer_retirement_events ledger.
--   * a retired row cannot be updated, re-resolved (e.g. finalize_dunnes_discovery_product's ON CONFLICT upsert) or
--     deleted, and its price history cannot gain, change or lose a row, except via restore_retired_retailer_offer
--     (the rollback path, also ledgered).
--   * a NEW duplicate cannot be created, concurrency-safely: every write that gives a Tesco/Dunnes/SuperValu row a SKU
--     (insert or SKU change) must claim (store, sku) in retailer_sku_owners, whose PRIMARY KEY lets exactly one of two
--     concurrent claimants commit under any isolation level; a visible holder is also refused up front. Existing
--     duplicates are grandfathered (one owner each) until repaired.
--
-- Owner identification is independent STRONG-tier barcode evidence, re-derived here (the app only proposes). Review-tier
-- evidence is NOT accepted by this policy version (a separate, independently verifiable AI path is future work):
--   Dunnes/SuperValu SKU: the LATEST observation for (gtin, store), strong tier, observed within 14 days, resolves exactly
--     this SKU from an active Tesco offer on the KEEPER's record whose own Tesco SKU is unshared.
--   Tesco SKU: the LATEST strong observation (<= 14 days) for the Tesco page's GTIN (origin SKU = this Tesco SKU) resolves
--     a Dunnes/SuperValu SKU held by exactly one active row, on the KEEPER's record.
-- Refused (ambiguous): any latest observation of the same evidence that lands on the duplicate's record; any positive
--   pair decision (latest review per pair exact_product/comparable_alternative) involving the duplicate; a live Tesco
--   first-price approval on the duplicate; keeper not active; offers not the same retailer SKU on different records.
do $$
begin
  if exists (select 1 from pg_constraint c where c.conrelid = 'public.store_products'::regclass and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%url_status%') then
    raise exception 'store_products has a url_status CHECK constraint: extend it to allow ''retired'' before applying this migration';
  end if;
end $$;
create table public.retailer_offer_retirement_events (
  id uuid primary key default gen_random_uuid(),
  event text not null check (event in ('retire', 'restore')),
  policy_version text not null check (policy_version ~ '^[a-z0-9-]{3,60}$'),
  offer_id uuid not null references public.store_products(id),
  store text not null check (store in ('tesco', 'dunnes', 'supervalu')),
  sku text not null check (length(btrim(sku)) > 0),
  offer_product_id uuid not null,
  keeper_offer_id uuid references public.store_products(id),
  keeper_product_id uuid,
  observation_id uuid references public.retailer_barcode_observations(id),
  retire_event_id uuid references public.retailer_offer_retirement_events(id),
  before_state jsonb not null check (jsonb_typeof(before_state) = 'object'),
  checks jsonb not null check (jsonb_typeof(checks) = 'object'),
  reason text not null check (length(btrim(reason)) >= 40),
  created_at timestamptz not null default now(),
  check ((event = 'retire') = (keeper_offer_id is not null and observation_id is not null and retire_event_id is null)),
  check ((event = 'restore') = (retire_event_id is not null))
);
create unique index retailer_offer_retirement_one_restore on public.retailer_offer_retirement_events(retire_event_id) where event = 'restore';
create index retailer_offer_retirement_offer on public.retailer_offer_retirement_events(offer_id, created_at desc);
comment on table public.retailer_offer_retirement_events is
  'Append-only ledger of duplicate retailer offer retirements (url_status retired, store_sku cleared) and their restores. before_state holds the original row.';
create function public.prevent_retirement_event_rewrite() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then raise exception 'retailer offer retirement events are append-only'; end if;
  new.created_at := now();
  if coalesce(current_setting('smie.retailer_offer_retirement', true), '') not in ('retire', 'restore') then
    raise exception 'retirement events are written only by the retirement functions';
  end if;
  return new;
end $$;
create trigger retailer_offer_retirement_events_append_only before insert or update or delete on public.retailer_offer_retirement_events
  for each row execute function public.prevent_retirement_event_rewrite();
create trigger retailer_offer_retirement_events_no_truncate before truncate on public.retailer_offer_retirement_events
  for each statement execute function public.prevent_retirement_event_rewrite();
alter table public.retailer_offer_retirement_events enable row level security;
revoke all on public.retailer_offer_retirement_events from public, anon, authenticated, service_role;
grant select on public.retailer_offer_retirement_events to service_role;
revoke all on function public.prevent_retirement_event_rewrite() from public, anon, authenticated, service_role;
-- One owner per active Tesco/Dunnes/SuperValu SKU. The PRIMARY KEY is the concurrency-safe guard; rows are maintained
-- only by the store_products triggers below (no direct grants). Backfilled with one owner per existing SKU (lowest id,
-- so grandfathered duplicates have exactly one owner).
create table public.retailer_sku_owners (
  store text not null check (store in ('tesco', 'dunnes', 'supervalu')),
  sku text not null check (length(btrim(sku)) > 0),
  offer_id uuid not null references public.store_products(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (store, sku)
);
create index retailer_sku_owners_offer on public.retailer_sku_owners(offer_id);
insert into public.retailer_sku_owners(store, sku, offer_id)
  select distinct on (s.store, s.store_sku) s.store, s.store_sku, s.id from public.store_products s
  where s.store in ('tesco', 'dunnes', 'supervalu') and nullif(btrim(coalesce(s.store_sku, '')), '') is not null
    and coalesce(s.url_status, '') <> 'retired'
  order by s.store, s.store_sku, s.id;
alter table public.retailer_sku_owners enable row level security;
revoke all on public.retailer_sku_owners from public, anon, authenticated, service_role;
grant select on public.retailer_sku_owners to service_role;
comment on table public.retailer_sku_owners is
  'One owning offer per active Tesco/Dunnes/SuperValu SKU; the primary key makes duplicate creation impossible under concurrency. Maintained by triggers.';
-- BEFORE guard on store_products: retired rows are frozen; retirement only through the function; a visible holder of
-- the SKU refuses a new claimant (grandfathered duplicates included).
create function public.guard_retailer_offer_retirement() returns trigger language plpgsql security definer set search_path = '' as $$
declare mode text := coalesce(current_setting('smie.retailer_offer_retirement', true), '');
begin
  if tg_op = 'DELETE' then
    if old.url_status = 'retired' then raise exception 'retired retailer offer % is never deleted', old.id; end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.url_status = 'retired' and mode <> 'restore' then
    raise exception 'retailer offer % is retired', old.id;
  end if;
  if new.url_status = 'retired' and (tg_op = 'INSERT' or old.url_status is distinct from 'retired') and mode <> 'retire' then
    raise exception 'retailer offers are retired only by retire_duplicate_retailer_offer';
  end if;
  if new.store in ('tesco', 'dunnes', 'supervalu') and nullif(btrim(coalesce(new.store_sku, '')), '') is not null
     and coalesce(new.url_status, '') <> 'retired' and mode <> 'restore'
     and (tg_op = 'INSERT' or new.store_sku is distinct from old.store_sku)
     and exists (select 1 from public.store_products d where d.store = new.store and d.store_sku = new.store_sku and d.id <> new.id) then
    raise exception 'retailer SKU % % is already held by another offer', new.store, new.store_sku;
  end if;
  return new;
end $$;
create trigger store_products_retirement_guard before insert or update or delete on public.store_products
  for each row execute function public.guard_retailer_offer_retirement();
revoke all on function public.guard_retailer_offer_retirement() from public, anon, authenticated, service_role;
-- AFTER claim on store_products: a row that gains a SKU claims it (unique; a concurrent claimant fails); a row that
-- loses a SKU hands ownership to another active holder (grandfathered duplicate / keeper) or releases it.
create function public.claim_retailer_sku() returns trigger language plpgsql security definer set search_path = '' as $$
declare mode text := coalesce(current_setting('smie.retailer_offer_retirement', true), ''); holder uuid;
begin
  if new.store not in ('tesco', 'dunnes', 'supervalu') then return null; end if;
  if tg_op = 'UPDATE' and nullif(btrim(coalesce(old.store_sku, '')), '') is not null
     and (new.store_sku is distinct from old.store_sku or new.url_status = 'retired') then
    select d.id into holder from public.store_products d
      where d.store = old.store and d.store_sku = old.store_sku and d.id <> old.id and coalesce(d.url_status, '') <> 'retired' order by d.id limit 1;
    if holder is null then delete from public.retailer_sku_owners o where o.store = old.store and o.sku = old.store_sku and o.offer_id = old.id;
    else update public.retailer_sku_owners o set offer_id = holder, claimed_at = now() where o.store = old.store and o.sku = old.store_sku and o.offer_id = old.id;
    end if;
  end if;
  if mode = 'restore' or nullif(btrim(coalesce(new.store_sku, '')), '') is null or coalesce(new.url_status, '') = 'retired' then return null; end if;
  if tg_op = 'INSERT' or new.store_sku is distinct from old.store_sku then
    begin
      insert into public.retailer_sku_owners(store, sku, offer_id) values (new.store, new.store_sku, new.id);
    exception when unique_violation then
      if (select o.offer_id from public.retailer_sku_owners o where o.store = new.store and o.sku = new.store_sku) is distinct from new.id then
        raise exception 'retailer SKU % % is already owned by another offer', new.store, new.store_sku using errcode = 'unique_violation';
      end if;
    end;
  end if;
  return null;
end $$;
create trigger store_products_claim_retailer_sku after insert or update of store_sku, url_status on public.store_products
  for each row execute function public.claim_retailer_sku();
revoke all on function public.claim_retailer_sku() from public, anon, authenticated, service_role;
-- Guard on price history: a retired offer's price observations can never be added, changed or removed (any writer).
create function public.guard_retired_offer_price() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('UPDATE', 'DELETE') and exists (select 1 from public.store_products s where s.id = old.store_product_id and s.url_status = 'retired') then
    raise exception 'price history of retired retailer offer % is frozen', old.store_product_id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and exists (select 1 from public.store_products s where s.id = new.store_product_id and s.url_status = 'retired') then
    raise exception 'retired retailer offer % cannot receive prices', new.store_product_id;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger price_observations_retired_offer_guard before insert or update or delete on public.price_observations
  for each row execute function public.guard_retired_offer_price();
revoke all on function public.guard_retired_offer_price() from public, anon, authenticated, service_role;
-- The latest observation per (gtin, store), as current_barcode_associations orders it.
create function public.latest_barcode_observation(p_gtin text, p_store text) returns uuid
language sql stable security definer set search_path = '' as $$
  select o.id from public.retailer_barcode_observations o
  where ltrim(o.gtin, '0') = ltrim(p_gtin, '0') and o.store = p_store
  order by o.observed_at desc, o.recorded_at desc limit 1
$$;
revoke all on function public.latest_barcode_observation(text, text) from public, anon, authenticated;
grant execute on function public.latest_barcode_observation(text, text) to service_role;
create function public.retire_duplicate_retailer_offer(p_policy_version text, p_keep_offer uuid, p_retire_offer uuid,
  p_observation uuid, p_checks jsonb, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare k record; r record; ob record; origin record; sku text; ev uuid; before jsonb;
begin
  if p_policy_version is distinct from 'retailer-duplicate-retire-v1' then raise exception 'unknown retirement policy'; end if;
  if length(btrim(coalesce(p_reason, ''))) < 40 or jsonb_typeof(p_checks) is distinct from 'object' then raise exception 'retirement needs checks and a reason'; end if;
  if p_keep_offer is null or p_retire_offer is null or p_keep_offer = p_retire_offer then raise exception 'keeper and duplicate must be two offers'; end if;
  -- Lock in id order (no deadlock between concurrent repairs).
  perform 1 from public.store_products where id in (p_keep_offer, p_retire_offer) order by id for update;
  select * into k from public.store_products where id = p_keep_offer;
  select * into r from public.store_products where id = p_retire_offer;
  if k.id is null or r.id is null then raise exception 'offer not found'; end if;
  if k.store is distinct from r.store or k.store not in ('tesco', 'dunnes', 'supervalu') then raise exception 'offers are not the same retailer'; end if;
  sku := nullif(btrim(coalesce(k.store_sku, '')), '');
  if sku is null or r.store_sku is distinct from k.store_sku then raise exception 'offers do not share a retailer SKU'; end if;
  if k.product_id is null or r.product_id is null or k.product_id = r.product_id then raise exception 'offers are not on different records'; end if;
  if k.url_status is distinct from 'resolved' then raise exception 'keeper is not an active offer'; end if;
  if r.url_status = 'retired' then raise exception 'duplicate already retired'; end if;
  -- Evidence: the latest STRONG barcode observation for its (gtin, store), within the 14-day window.
  select * into ob from public.retailer_barcode_observations where id = p_observation;
  if ob.id is null then raise exception 'evidence observation not found'; end if;
  if ob.outcome is distinct from 'identity_consistent' or ob.tier is distinct from 'strong' then
    raise exception 'evidence must be a strong-tier identity-consistent resolution (review tier is not accepted by this policy)';
  end if;
  if ob.observed_at < now() - interval '14 days' then raise exception 'evidence outside the 14-day window'; end if;
  if public.latest_barcode_observation(ob.gtin, ob.store) is distinct from ob.id then raise exception 'a later observation supersedes the evidence'; end if;
  select * into origin from public.store_products where id = ob.gtin_origin_store_product_id;
  if origin.id is null or origin.store <> 'tesco' then raise exception 'evidence origin is not a Tesco offer'; end if;
  if k.store in ('dunnes', 'supervalu') then
    if ob.store <> k.store or ob.resolved_sku is distinct from sku then raise exception 'evidence does not resolve this SKU'; end if;
    if origin.product_id is distinct from k.product_id or origin.url_status is distinct from 'resolved' then
      raise exception 'evidence origin is not an active Tesco offer on the keeper record';
    end if;
    if origin.store_sku is null or (select count(*) from public.store_products d where d.store = 'tesco' and d.store_sku = origin.store_sku) <> 1 then
      raise exception 'evidence origin Tesco SKU is shared';
    end if;
    -- Any CURRENT (latest per gtin) resolution of this SKU from a Tesco offer on the duplicate's record = ambiguous.
    if exists (select 1 from public.retailer_barcode_observations x join public.store_products t on t.id = x.gtin_origin_store_product_id
        where x.store = k.store and x.resolved_sku = sku and x.outcome = 'identity_consistent'
          and t.product_id = r.product_id and public.latest_barcode_observation(x.gtin, x.store) = x.id) then
      raise exception 'the duplicate record also has barcode support for this SKU';
    end if;
  else
    if ob.gtin_origin_sku is distinct from sku then raise exception 'evidence is not for this Tesco SKU'; end if;
    if (select count(*) from public.store_products d where d.store = ob.store and d.store_sku = ob.resolved_sku) <> 1
       or not exists (select 1 from public.store_products d where d.store = ob.store and d.store_sku = ob.resolved_sku
         and d.product_id = k.product_id and d.url_status = 'resolved') then
      raise exception 'resolved retailer offer is not uniquely on the keeper record';
    end if;
    -- Any CURRENT resolution of this Tesco SKU's GTIN that lands on the duplicate's record = ambiguous.
    if exists (select 1 from public.retailer_barcode_observations x join public.store_products d on d.store = x.store and d.store_sku = x.resolved_sku
        where x.gtin_origin_sku = sku and x.outcome = 'identity_consistent' and d.product_id = r.product_id
          and public.latest_barcode_observation(x.gtin, x.store) = x.id) then
      raise exception 'the duplicate record also has barcode support for this SKU';
    end if;
    if exists (select 1 from public.tesco_first_price_approvals a where a.store_product_id = r.id
        and a.consumed_at is null and a.revoked_at is null and a.expires_at > now()) then
      raise exception 'the duplicate holds a live first-price approval';
    end if;
  end if;
  if exists (select 1 from (select distinct on (least(v.left_offer_id, v.right_offer_id), greatest(v.left_offer_id, v.right_offer_id)) v.classification
        from public.retailer_offer_pair_reviews v where v.left_offer_id = r.id or v.right_offer_id = r.id
        order by least(v.left_offer_id, v.right_offer_id), greatest(v.left_offer_id, v.right_offer_id), v.reviewed_at desc) z
      where z.classification in ('exact_product', 'comparable_alternative')) then
    raise exception 'a positive pair decision involves the duplicate offer';
  end if;
  before := jsonb_build_object('offer', to_jsonb(r), 'keeper', to_jsonb(k),
    'observation', to_jsonb(ob) - 'response_body' - 'result_items',
    'price_observations', (select count(*) from public.price_observations p where p.store_product_id = r.id),
    'last_price_at', (select max(p.observed_at) from public.price_observations p where p.store_product_id = r.id));
  perform set_config('smie.retailer_offer_retirement', 'retire', true);
  -- product_id := null frees the wrong record's (product_id, store) slot so its CORRECT offer can be attached later through
  -- the existing guarded paths; the record stays named in the ledger (offer_product_id, before_state).
  update public.store_products set url_status = 'retired', store_sku = null, product_id = null where id = r.id;
  insert into public.retailer_offer_retirement_events(event, policy_version, offer_id, store, sku, offer_product_id, keeper_offer_id, keeper_product_id,
      observation_id, before_state, checks, reason)
    values ('retire', p_policy_version, r.id, r.store, sku, r.product_id, k.id, k.product_id, ob.id, before, p_checks, p_reason)
    returning id into ev;
  perform set_config('smie.retailer_offer_retirement', '', true);
  return ev;
end $$;
revoke all on function public.retire_duplicate_retailer_offer(text, uuid, uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.retire_duplicate_retailer_offer(text, uuid, uuid, uuid, jsonb, text) to service_role;
-- Rollback: restores exactly the retired row's url_status and SKU from its retire event (once per event). The restored
-- row rejoins its SKU as a grandfathered duplicate (the keeper keeps ownership).
create function public.restore_retired_retailer_offer(p_retire_event uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare e record; o record; ev uuid;
begin
  if length(btrim(coalesce(p_reason, ''))) < 40 then raise exception 'restore needs a reason'; end if;
  select * into e from public.retailer_offer_retirement_events where id = p_retire_event and event = 'retire';
  if e.id is null then raise exception 'retire event not found'; end if;
  if exists (select 1 from public.retailer_offer_retirement_events x where x.retire_event_id = e.id) then raise exception 'already restored'; end if;
  select * into o from public.store_products where id = e.offer_id for update;
  if o.url_status is distinct from 'retired' or o.product_id is not null then raise exception 'offer is not in its retired state'; end if;
  if exists (select 1 from public.store_products s where s.product_id = e.offer_product_id and s.store = o.store) then
    raise exception 'the record has another % offer now; restore would break one offer per record and retailer', o.store;
  end if;
  perform set_config('smie.retailer_offer_retirement', 'restore', true);
  update public.store_products set url_status = e.before_state->'offer'->>'url_status', store_sku = e.sku, product_id = e.offer_product_id where id = o.id;
  insert into public.retailer_offer_retirement_events(event, policy_version, offer_id, store, sku, offer_product_id, retire_event_id, before_state, checks, reason)
    values ('restore', e.policy_version, o.id, o.store, e.sku, e.offer_product_id, e.id, jsonb_build_object('offer', to_jsonb(o)), '{}'::jsonb, p_reason)
    returning id into ev;
  perform set_config('smie.retailer_offer_retirement', '', true);
  return ev;
end $$;
revoke all on function public.restore_retired_retailer_offer(uuid, text) from public, anon, authenticated;
grant execute on function public.restore_retired_retailer_offer(uuid, text) to service_role;
