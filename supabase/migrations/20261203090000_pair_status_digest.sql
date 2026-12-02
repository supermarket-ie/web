-- Pair-status egress (2 Dec 2026). The project exceeded its Supabase egress quota (HTTP 402 exceed_egress_quota on every
-- API call). current_pair_review_status_json(now(), true) returns ~1.6 MB (1,882 active rows) and every web task re-read it
-- every 60 s to keep match revocation immediate: ~2.3 GB per task per day.
--
-- current_pair_review_status_digest(p_active_only): an MD5 of the SAME rows current_pair_review_status_json returns at
-- now() (same side-cache refresh, same verdict function, same filter), aggregated in a fixed order so equal status gives an
-- equal digest. The app checks the digest every 60 s (32 bytes) and downloads the rows only when it changes. Any revocation,
-- SKU change, identity change, evidence-time change or expiry changes a row, so it changes the digest: the 60-second
-- revocation window is unchanged. Read-only apart from the existing idempotent cache refresh. service_role only.
create or replace function public.current_pair_review_status_digest(p_active_only boolean default false)
returns text
language plpgsql volatile security invoker set search_path = '' as $$
begin
  perform public.refresh_pair_review_side_cache();
  return (
    select md5(coalesce(jsonb_agg(to_jsonb(s) order by s.left_offer_id, s.right_offer_id, s.reviewed_at, s.classification), '[]'::jsonb)::text)
    from public.pair_review_status_rows_cached(now(), p_active_only) s
  );
end $$;
revoke all on function public.current_pair_review_status_digest(boolean) from public, anon, authenticated;
grant execute on function public.current_pair_review_status_digest(boolean) to service_role;
