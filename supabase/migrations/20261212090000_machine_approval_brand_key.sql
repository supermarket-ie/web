-- Machine pair approvals: brand comparison ignores punctuation, spaces and diacritics (owner-approved 11 Dec 2026,
-- docs/proposals/tesco-identity-decisions-20261206.md section 3).
--
-- 6 Dec 2026: the app approved 20 barcode-matched pairs and this function refused all 20 with "manufacturer brand
-- contradiction or missing" because the stamped brands differed only in form: COLMANS vs Colman's, SARSONS vs
-- Sarson's, ROWNTREES vs Rowntree's, ABRA KEBABRA vs Abrakebabra, Nescafe vs Nescafé.
--
-- Change: ONLY the comparison. Brands agree when equal (as before), when one is the other followed by a space (as
-- before), or when public.brand_key() of both is equal and non-empty: lower case, NFKD, every non-alphanumeric removed
-- (combining accents, apostrophes, spaces, punctuation). The identities stamped on the review rows are NOT changed, so
-- the sticky identity_changed rule and every existing approval behave exactly as before. A different brand or a
-- sub-brand (Azera vs Nescafe, Kerry vs Kerrygold) still has a different key and is still refused.
-- The rest of record_machine_pair_approval is copied unchanged from 20261126090000_barcode_review_acceptances.sql.
create or replace function public.brand_key(p_brand text)
returns text language sql immutable parallel safe set search_path = '' as $$
  select lower(regexp_replace(normalize(coalesce(p_brand, ''), NFKD), '[^[:alnum:]]', '', 'g'))
$$;
revoke all on function public.brand_key(text) from public, anon, authenticated;
grant execute on function public.brand_key(text) to service_role;

create or replace function public.record_machine_pair_approval(
  p_policy_version text, p_offer_a uuid, p_offer_b uuid, p_source_a uuid, p_source_b uuid, p_gtin text,
  p_checks jsonb, p_rationale text, p_model_assessment jsonb default '{}'::jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  a record; b record; l record; r record; t record; x record;
  sa record; sb record; review_id uuid; v jsonb;
  g text := nullif(ltrim(btrim(coalesce(p_gtin, '')), '0'), '');
  v_bases text[] := case when p_policy_version = 'barcode-review-ai-v1' then array['strong', 'ai_review'] else array['strong'] end;
  own_label constant text := '^(dunnes( stores)?|supervalu|tesco|simply better|signature tastes)( |$)';
begin
  if not exists (select 1 from public.pair_approval_policies where policy_version = p_policy_version) then
    raise exception 'unknown machine policy %', p_policy_version;
  end if;
  if g is null or p_gtin !~ '^[0-9]{8,14}$' then raise exception 'machine approval needs a GTIN'; end if;
  if jsonb_typeof(p_checks) is distinct from 'object' or jsonb_typeof(p_model_assessment) is distinct from 'object' then
    raise exception 'checks and model assessment must be objects';
  end if;
  if coalesce(p_model_assessment->>'verdict', 'none') not in ('none', 'exact') then
    raise exception 'a model verdict other than exact can never be approved';
  end if;
  -- The review policy approves ONLY a pair in which at least one side's association is an AI-accepted REVIEW-tier
  -- association (public.retailer_barcode_review_acceptances); its ledger rows say so in reviewer and machine_evidence.
  if p_policy_version = 'barcode-review-ai-v1' and p_checks->>'association_basis' is distinct from 'ai_review' then
    raise exception 'review policy needs association_basis ai_review';
  end if;
  select id, product_id, store, store_sku into a from public.store_products where id = p_offer_a;
  select id, product_id, store, store_sku into b from public.store_products where id = p_offer_b;
  if a.id is null or b.id is null or a.store = b.store then raise exception 'two offers of different retailers required'; end if;
  if a.product_id is null or a.product_id is distinct from b.product_id then raise exception 'offers are not on the same catalogue record'; end if;
  -- A human decision on this pair (of any classification) always takes precedence: the machine never overrides
  -- or re-approves it. Changing such a pair is a human exception.
  if exists (select 1 from public.retailer_offer_pair_reviews h where h.decision_kind = 'human'
      and h.left_offer_id = least(a.id::text, b.id::text)::uuid and h.right_offer_id = greatest(a.id::text, b.id::text)::uuid) then
    raise exception 'a human decision exists for this pair';
  end if;
  if a.store_sku is null or b.store_sku is null
     or (select count(*) from public.store_products d where d.store = a.store and d.store_sku = a.store_sku) <> 1
     or (select count(*) from public.store_products d where d.store = b.store and d.store_sku = b.store_sku) <> 1 then
    raise exception 'offer SKU missing or shared';
  end if;
  -- Barcode association, re-read from the append-only evidence (never the caller): an active strong association
  -- whose GTIN origin is a Tesco offer of this record and whose resolved SKU is the non-Tesco offer's SKU.
  for x in select * from (values (a.id, a.store, a.store_sku), (b.id, b.store, b.store_sku)) s(id, store, sku) where s.store <> 'tesco' loop
    if not exists (select 1 from public.current_machine_associations c
        join public.store_products o on o.id = c.gtin_origin_store_product_id
        where ltrim(c.gtin, '0') = g and c.store = x.store and c.resolved_sku = x.sku and c.status = 'active' and c.basis = any(v_bases)
          and o.store = 'tesco' and o.product_id = a.product_id
          and (a.store <> 'tesco' or o.id = a.id) and (b.store <> 'tesco' or o.id = b.id)) then
      raise exception 'no active barcode association for % SKU %', x.store, x.sku;
    end if;
  end loop;
  -- Without a Tesco side, the origin Tesco offer's own recent page must state this GTIN (for a Tesco side the
  -- stamped page identity is checked below).
  -- Both sides' associations must come from the SAME origin Tesco offer, and that offer's page must state the GTIN.
  if a.store <> 'tesco' and b.store <> 'tesco' and not exists (
      select 1 from public.current_machine_associations c
      join public.current_machine_associations c2 on c2.gtin_origin_store_product_id = c.gtin_origin_store_product_id
        and ltrim(c2.gtin, '0') = g and c2.store = b.store and c2.resolved_sku = b.store_sku and c2.status = 'active' and c2.basis = any(v_bases)
      join public.store_products o on o.id = c.gtin_origin_store_product_id
      join public.tesco_direct_collection_pages p on p.requested_url = 'https://www.tesco.ie/shop/en-IE/products/' || o.store_sku
      where ltrim(c.gtin, '0') = g and c.store = a.store and c.resolved_sku = a.store_sku and c.status = 'active' and c.basis = any(v_bases)
        and p.outcome = 'ok' and p.http_status = 200 and p.created_at >= now() - interval '12 days'
        and nullif(ltrim(public.tesco_page_projection(p.parsed, o.store_sku)->>'gtin', '0'), '') = g) then
    raise exception 'origin Tesco page does not state the GTIN';
  end if;
  if p_policy_version = 'barcode-review-ai-v1' and not exists (
      select 1 from public.current_barcode_review_acceptances v
      where v.status = 'active' and ltrim(v.gtin, '0') = g and v.retailer_offer_id in (a.id, b.id)) then
    raise exception 'no active AI-accepted review association for this pair';
  end if;
  -- Sources: the kind follows the offer's store; hash and capture time come from the source row itself.
  for x in select * from (values ('a', a.store, p_source_a), ('b', b.store, p_source_b)) s(which, store, src) loop
    if x.store = 'tesco' then
      select 'tesco_page'::text as kind, p.id, p.body_sha256 as hash, p.created_at as at into t
        from public.tesco_direct_collection_pages p where p.id = x.src;
    else
      select 'retailer_response'::text as kind, e.id, e.body_sha256 as hash, e.retrieved_at as at into t
        from public.retailer_identity_responses e where e.id = x.src;
    end if;
    if t.id is null then raise exception 'source % not found', x.which; end if;
    if t.at < now() - interval '12 days' then raise exception 'source % older than the machine freshness limit', x.which; end if;
    if x.which = 'a' then sa := t; else sb := t; end if;
  end loop;
  if a.id::text < b.id::text then l := a; r := b; else l := b; r := a; end if;
  insert into public.retailer_offer_pair_reviews(left_offer_id, right_offer_id, classification,
      left_source_kind, left_source_id, left_source_hash, left_captured_at,
      right_source_kind, right_source_id, right_source_hash, right_captured_at,
      rationale, reviewer, checked_attributes, model_assessment, decision_kind, policy_version, machine_evidence)
    values (l.id, r.id, 'exact_product',
      case when l.id = a.id then sa.kind else sb.kind end, case when l.id = a.id then sa.id else sb.id end,
      case when l.id = a.id then sa.hash else sb.hash end, case when l.id = a.id then sa.at else sb.at end,
      case when r.id = a.id then sa.kind else sb.kind end, case when r.id = a.id then sa.id else sb.id end,
      case when r.id = a.id then sa.hash else sb.hash end, case when r.id = a.id then sa.at else sb.at end,
      p_rationale, 'machine:' || p_policy_version,
      '["gtin_barcode_search","sku_binding","source_freshness","manufacturer_brand","retail_pack","variant","formulation","own_label_absent"]'::jsonb,
      p_model_assessment, 'machine', p_policy_version,
      jsonb_build_object('gtin', g, 'checks', p_checks, 'source_a', p_source_a, 'source_b', p_source_b))
    returning id into review_id;
  -- Material identity contradictions in the identities the triggers just stamped from the evidence itself.
  select left_identity, right_identity into x from public.retailer_offer_pair_reviews where id = review_id;
  if (x.left_identity->>'brand') is null or (x.right_identity->>'brand') is null
     or not (x.left_identity->>'brand' = x.right_identity->>'brand'
             or starts_with(x.left_identity->>'brand', (x.right_identity->>'brand') || ' ')
             or starts_with(x.right_identity->>'brand', (x.left_identity->>'brand') || ' ')
             or (public.brand_key(x.left_identity->>'brand') <> ''
                 and public.brand_key(x.left_identity->>'brand') = public.brand_key(x.right_identity->>'brand'))) then
    raise exception 'manufacturer brand contradiction or missing';
  end if;
  if (x.left_identity->>'brand') ~ own_label or (x.right_identity->>'brand') ~ own_label
     or (x.left_identity->>'title') ~ own_label or (x.right_identity->>'title') ~ own_label then
    raise exception 'own-label product cannot be a cross-retailer exact match';
  end if;
  if x.left_identity ? 'pack' and x.right_identity ? 'pack' and x.left_identity->>'pack' <> x.right_identity->>'pack' then
    raise exception 'retail pack contradiction';
  end if;
  if (l.store = 'tesco' and not (x.left_identity ? 'gtin')) or (r.store = 'tesco' and not (x.right_identity ? 'gtin')) then
    raise exception 'Tesco page does not state the GTIN';
  end if;
  foreach v in array array[x.left_identity, x.right_identity] loop
    if v ? 'gtin' and v->>'gtin' <> g then raise exception 'GTIN contradiction'; end if;
  end loop;
  insert into public.machine_pair_decisions(policy_version, left_offer_id, right_offer_id, gtin, decision, reasons, evidence, model_assessment, review_id)
    values (p_policy_version, l.id, r.id, g, 'approved', '[]'::jsonb, jsonb_build_object('checks', p_checks), p_model_assessment, review_id);
  return review_id;
end $$;
revoke all on function public.record_machine_pair_approval(text, uuid, uuid, uuid, uuid, text, jsonb, text, jsonb) from public, anon, authenticated;
grant execute on function public.record_machine_pair_approval(text, uuid, uuid, uuid, uuid, text, jsonb, text, jsonb) to service_role;
