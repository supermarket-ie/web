# Duplicate retailer offer retirement (policy `retailer-duplicate-retire-v1`)

Migration `supabase/migrations/20261213090000_retailer_offer_retirement.sql`, **not applied**. Owner request 12 Dec 2026.
No bulk repair runs until this migration and the dry-run outcome below have been reviewed.

## Problem
The same retailer SKU sits on several `store_products` rows on different canonical records. The owner's production inspection found
57 Dunnes, 64 SuperValu and 276 Tesco SKUs, 486 excess rows, and 22,285 price observations on duplicate rows.
Every identity guard counts rows per `(store, store_sku)`, so the correct copy is held as `sku_shared` and cannot be paired,
accepted or onboarded. Rows must not be deleted: `price_observations.store_product_id` (and other evidence) is `ON DELETE CASCADE`.

## Mechanism
One wrong copy at a time is retired, never deleted:
- `url_status := 'retired'`. The row drops out of `trusted_retailer_offers` and `latest_prices` (both require `url_status = 'resolved'` and a non-empty SKU), every coverage view, `select_store_products_for_refresh`, and every Dunnes, SuperValu and Tesco worker selection (all select `resolved`). Legacy scripts that re-resolve `failed`/`pending` rows never see `retired`.
- `store_sku := null`. The row drops out of every per-SKU count without redefining any of them: `current_pair_review_status` (`suspended_sku_changed`), `accept_barcode_review_association`, Tesco repair activation, and the TypeScript `skuShared` / onboarding-owner / regroup loaders.
- Everything else is untouched: product_id, store_url, name, prices, receipts, evidence and reviews. The full before-state, including the original SKU, the keeper and the evidence, goes in the append-only `retailer_offer_retirement_events` ledger.
- Guards:
  - A trigger on `store_products` refuses any update or delete of a retired row. That covers the Dunnes discovery `ON CONFLICT (product_id, store)` upsert, which would otherwise re-resolve it.
  - Retirement can only happen through the function.
  - A NEW duplicate is refused: an insert, or a SKU change, to a Tesco/Dunnes/SuperValu SKU already held by another non-retired row. Existing duplicates are grandfathered and stay writable with an unchanged SKU until repaired.
  - A trigger on `price_observations` refuses any price for a retired row, whatever the writer.
- Rollback: `restore_retired_retailer_offer(event, reason)` restores exactly the prior `url_status` and SKU, once per event, and is ledgered.

## Independent owner identification (re-derived in the database)
- **Dunnes / SuperValu SKU.** The latest identity-consistent observation for `(gtin, store)`, at most 14 days old, must resolve exactly this SKU from an active Tesco offer on the keeper's record whose own Tesco SKU is unshared. Review tier also needs an independent `verified_exact` model assessment.
- **Tesco SKU.** The latest strong observation for the page's GTIN (origin SKU = this Tesco SKU), at most 14 days old, must resolve a Dunnes/SuperValu SKU held by exactly one active row on the keeper's record.
- **Refused as ambiguous:**
  - any current resolution of the same evidence that lands on the duplicate's record;
  - a latest pair review (exact_product or comparable_alternative) involving the duplicate;
  - a live Tesco first-price approval on the duplicate;
  - a keeper that isn't `resolved`;
  - offers that aren't the same retailer SKU on different records.

## Tests
- `src/lib/retailer-offer-retirement-sql.test.ts` (PGlite) runs against the real `finalize_store_scrape_product` (Dunnes/SuperValu price writer), `select_store_products_for_refresh`, `trusted_retailer_offers`/`latest_prices`, `finalize_dunnes_discovery_product`, and the barcode and pair-review ledgers. It covers:
  - history is kept;
  - the duplicate is excluded from current prices and refresh;
  - writers cannot price, re-resolve, update or delete a retired row;
  - no new duplicates;
  - grandfathered duplicates still price;
  - every refusal;
  - the Tesco rules;
  - rollback once;
  - the ledger is append-only;
  - anon/authenticated cannot call the functions.
- `src/lib/duplicate-offer-retirement.test.ts` covers the planner.
- Full suite: 1,710 passed before the planner was added; planner 6/6.

## Dry run (13 Dec 2026, read-only, `scripts/duplicate-offer-retire.ts`)
| Store | Shared SKUs | retire (strong) | retire_needs_ai (review tier) | refused: no barcode claim | refused: claim stale (> 14 days) | other refusals |
|---|---|---|---|---|---|---|
| Dunnes | 57 | 1 | 4 | 38 | 13 | 2 positive pair on duplicate |
| SuperValu | 64 | 3 | 2 | 51 | 8 | 0 |
| Tesco | 276 | 0 | 0 | 254 | 14 (stale or not strong) | 8 resolved offer shared, 1 keeper not active |

- Plannable now: 10 excess rows (4 strong, 6 needing AI). 9 of those keeper records are priced at all three retailers.
- The 7 database refusals of 12 Dec: 6 are `retire_needs_ai`. Dunnes 100200789 (Avonmore Protein Gold Chocolate, three records) is refused because a positive pair decision involves a duplicate, so it needs a human decision.
- **The bottleneck is evidence, not the mechanism.** 343 SKUs have no current barcode claim from any copy's record, and 35 claims are older than 14 days. The next step is read-only governed barcode capture from the Tesco offers on each copy's record (and from each Tesco copy's GTIN), then re-plan.
- Tesco SKUs also need their resolved Dunnes/SuperValu offer to be unshared, so run Dunnes/SuperValu first.

## Rollout
1. **Preflight (owner, read-only):**
   ```sql
   select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.store_products'::regclass;
   select tgname from pg_trigger where tgrelid = 'public.store_products'::regclass and not tgisinternal;
   ```
   The migration aborts by design if a CHECK on `url_status` exists; extend it to allow `'retired'` first.
2. Apply the migration (owner, ChatGPT Supabase route).
3. Dry run, then `APPLY=1 STORES=dunnes,supervalu LIMIT=…` for strong plans. Review-tier plans need an AI-backed runner (not in this PR).
4. Measure the net change in fully verified three-store products after the machine pair run, not the number of rows retired.
5. Tesco plans after their Dunnes/SuperValu SKUs are unshared.

## Known side effects
- Retiring a **Tesco** row fires `links_on_offer_change`, which reopens `tesco_verified_links` for that Tesco SKU, including the keeper's. The keeper then needs re-verification; measure this in the Tesco tranche.
- A record whose copy was retired keeps its `(product_id, store)` slot, because production has `UNIQUE (product_id, store)`. That retailer cannot be re-attached to that record by insert or upsert, which is intended: it is the wrong record. It can be re-attached through restore or a future guarded move.

## Partial unique index (recurrence)
- `create unique index concurrently store_products_active_retailer_sku on public.store_products (store, store_sku) where store in ('tesco','dunnes','supervalu') and store_sku is not null;`
- Retired rows have a null SKU, so they are excluded. Production has no unique constraint on `(store, store_sku)`, which is why the duplicates exist.
- The index can only be created after **every** remaining duplicate is retired or resolved. With 397 shared SKUs that won't be soon.
- Until then, the migration's no-new-duplicates trigger gives the same protection for new rows and SKU changes, and grandfathers existing duplicates.
- Add the index as a later migration once `select store, store_sku from store_products where store in (...) and store_sku is not null group by 1, 2 having count(*) > 1` returns no rows.
