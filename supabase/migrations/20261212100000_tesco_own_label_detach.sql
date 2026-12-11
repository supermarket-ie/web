-- Own-label Tesco offers on branded records (owner-approved 11 Dec 2026, docs/proposals/tesco-identity-decisions-20261206.md
-- section 1). Policy tesco-detach-own-label-v1, a SEPARATE path: detach_tesco_offer (tesco-detach-v1) is unchanged and still
-- refuses own-label offers.
--
-- A Tesco OWN-LABEL offer ("Tesco Smoked Paprika 48g") mapped to a record whose Dunnes AND SuperValu offers are a BRANDED
-- product (Schwartz Smoked Paprika 40g) is held forever by the identity gate, and blocks onboarding of the branded Tesco SKU
-- ("target record already has a Tesco offer"). An own-label product is never an exact match for a branded one, so the
-- own-label offer moves onto ITS OWN new record, named from its own retained Tesco page. Nothing is deleted: prices,
-- receipts and evidence stay with the offer; the record keeps its Dunnes and SuperValu offers; catalogue_repairs keeps the
-- full before-state. The branded Tesco SKU then goes through the unchanged onboard_barcode_tesco_offer.
--
-- The app policy (src/lib/tesco-own-label-detach.ts) requires that Dunnes and SuperValu state the SAME branded product
-- under the strict comparison and that the Tesco SKU is a different product. This function independently requires:
--   * a Tesco offer bound to its own retained provider evidence (<= 30 days) whose name or brand is Tesco own-label, with
--     a complete identity (name, brand, GTIN);
--   * on the same record, at least one SKU-bearing Dunnes AND one SKU-bearing SuperValu offer, none of them own-label;
--   * no positive pair decision involving the Tesco offer;
--   * a catalogue category and a reason of at least 40 characters.
alter table public.catalogue_repairs drop constraint catalogue_repairs_kind_check;
alter table public.catalogue_repairs add constraint catalogue_repairs_kind_check
  check (kind in ('regroup', 'attach_supervalu', 'onboard_tesco', 'detach_tesco', 'detach_tesco_own_label'));

create function public.detach_tesco_own_label_offer(p_policy_version text, p_tesco_offer uuid, p_evidence_id uuid, p_category text,
  p_checks jsonb, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t record; ev record; n uuid; before jsonb; name text; brand text; g text;
  own_label constant text := '^(tesco|dunnes( stores)?|supervalu|simply better|signature tastes)( |$)';
begin
  if p_policy_version is distinct from 'tesco-detach-own-label-v1' then raise exception 'unknown own-label detach policy'; end if;
  if length(trim(coalesce(p_reason, ''))) < 40 or jsonb_typeof(p_checks) is distinct from 'object' then raise exception 'detach needs checks and a reason'; end if;
  if p_category is null or p_category not in ('Dairy', 'Meat', 'Vegetables', 'Fruit', 'Bakery', 'Breakfast', 'Pasta & Rice', 'Tinned', 'Condiments',
      'Beverages', 'Snacks', 'Frozen', 'Dairy Alternatives', 'Household', 'Personal Care', 'Baking', 'Spreads', 'Fish', 'Baby', 'Chilled',
      'Pet Care', 'Oils', 'Seasoning', 'Stock') then
    raise exception 'a new record needs a catalogue category';
  end if;
  select id, product_id, store, store_sku into t from public.store_products where id = p_tesco_offer for update;
  if t.id is null or t.store <> 'tesco' or t.product_id is null then raise exception 'not a Tesco offer on a record'; end if;
  perform 1 from public.products where id = t.product_id for update;
  select e.id, e.raw_item, e.captured_at into ev from public.tesco_apify_provider_evidence e
    where e.id = p_evidence_id and e.store_product_id = t.id and e.sku = t.store_sku;
  if ev.id is null then raise exception 'retained Tesco evidence not bound to this offer'; end if;
  if ev.captured_at < now() - interval '30 days' then raise exception 'retained Tesco evidence too old'; end if;
  name := trim(coalesce(ev.raw_item->>'name', '')); brand := trim(coalesce(ev.raw_item->>'brand_name', ''));
  g := nullif(ltrim(coalesce(ev.raw_item->>'gtin', ''), '0'), '');
  if length(name) < 6 or length(brand) < 2 or g is null or g !~ '^[0-9]{8,14}$' then raise exception 'retained Tesco identity incomplete'; end if;
  if not (lower(brand) ~ '^tesco( |$)' or lower(name) ~ '^tesco( |$)') then
    raise exception 'not a Tesco own-label offer (use detach_tesco_offer)';
  end if;
  if not exists (select 1 from public.store_products s where s.product_id = t.product_id and s.store = 'dunnes' and s.store_sku is not null
        and lower(coalesce(s.store_product_name, '')) !~ own_label and lower(coalesce(s.brand, '')) !~ own_label)
     or not exists (select 1 from public.store_products s where s.product_id = t.product_id and s.store = 'supervalu' and s.store_sku is not null
        and lower(coalesce(s.store_product_name, '')) !~ own_label and lower(coalesce(s.brand, '')) !~ own_label) then
    raise exception 'the record has no branded Dunnes and SuperValu offers';
  end if;
  if exists (select 1 from public.store_products s where s.product_id = t.product_id and s.store in ('dunnes', 'supervalu')
      and (lower(coalesce(s.store_product_name, '')) ~ own_label or lower(coalesce(s.brand, '')) ~ own_label)) then
    raise exception 'the record holds own-label peer offers';
  end if;
  if exists (select 1 from public.retailer_offer_pair_reviews r
      where r.classification in ('exact_product', 'comparable_alternative') and (r.left_offer_id = t.id or r.right_offer_id = t.id)) then
    raise exception 'a positive pair decision involves this offer';
  end if;
  select jsonb_build_object('record', to_jsonb(p.*), 'offers', (select jsonb_agg(to_jsonb(s.*)) from public.store_products s where s.product_id = t.product_id))
    into before from public.products p where p.id = t.product_id;
  insert into public.products(canonical_name, brand, category) values (name, brand, p_category) returning id into n;
  update public.store_products set product_id = n where id = t.id;
  insert into public.catalogue_repairs(policy_version, kind, gtin, tesco_offer_id, from_product_id, to_product_id, moved_offer_ids, before_state, checks, reason)
    values (p_policy_version, 'detach_tesco_own_label', g, t.id, t.product_id, n, array[t.id], before, p_checks, p_reason);
  return n;
end $$;
revoke all on function public.detach_tesco_own_label_offer(text, uuid, uuid, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.detach_tesco_own_label_offer(text, uuid, uuid, text, jsonb, text) to service_role;
