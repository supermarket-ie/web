# Duplicate retailer offer retirement (policy `retailer-duplicate-retire-v1`)

Migration `supabase/migrations/20261213090000_retailer_offer_retirement.sql`, **not applied**.
- Owner request 12 Dec 2026; design approved in principle 13 Dec.
- Hardened 13 Dec after owner review (see "Changes after review").
- No bulk repair runs until the hardened migration and the dry-run outcome below have been reviewed and the migration applied.

## Problem
The same retailer SKU sits on several `store_products` rows on different canonical records. The owner's production inspection found
57 Dunnes, 64 SuperValu and 276 Tesco SKUs, 486 excess rows, and 22,285 price observations on duplicate rows.
Every identity guard counts rows per `(store, store_sku)`, so the correct copy is held as `sku_shared` and cannot be paired,
accepted or onboarded. Rows must not be deleted: `price_observations.store_product_id` (and other evidence) is `ON DELETE CASCADE`.

## Mechanism
One wrong copy at a time is retired, never deleted. In one update:
- `url_status := 'retired'`. The row drops out of `trusted_retailer_offers` and `latest_prices` (both require `url_status = 'resolved'` and a non-empty SKU), every coverage view, `select_store_products_for_refresh`, and every Dunnes, SuperValu and Tesco worker selection (all select `resolved`). Legacy scripts that re-resolve `failed`/`pending` rows never see `retired`.
- `store_sku := null`. The row drops out of every per-SKU count without redefining any of them: `current_pair_review_status` (`suspended_sku_changed`), `accept_barcode_review_association`, Tesco repair activation, and the TypeScript `skuShared` / onboarding-owner / regroup loaders.
- `product_id := null`. This frees the wrong record's `(product_id, store)` slot (see "Record slot" below).
- Everything else is untouched: the row id, store_url, name, prices, receipts, evidence and reviews. The ledger `retailer_offer_retirement_events` is append-only and keeps:
  - the original SKU and record (`offer_product_id`);
  - the keeper, the evidence observation, and the full before-state.

### Guards
- **Retired rows are frozen.** Any update or delete of a retired row is refused, except by the restore function. Retirement itself is only possible through `retire_duplicate_retailer_offer`.
- **Price history of a retired row is frozen.** A trigger on `price_observations` refuses, for any writer:
  - an INSERT for a retired row;
  - an UPDATE of any column (price, was_price, observed_at, source…) of a retired row's observation;
  - re-pointing an observation onto or off a retired row;
  - a DELETE.
- **No new duplicates, concurrency-safe.** Every write that gives a Tesco/Dunnes/SuperValu row a SKU (insert, or SKU change) must claim `(store, sku)` in `retailer_sku_owners` (an AFTER trigger). Its PRIMARY KEY means that of two concurrent claimants exactly one commits, under any isolation level:
  - **READ COMMITTED:** the second transaction blocks on the unique index until the first commits, gets `unique_violation`, and is refused with "already owned by another offer".
  - **REPEATABLE READ / SERIALIZABLE:** the same refusal applies, because the owner lookup cannot see the winner, and an unseen owner still counts as "another offer".
  - A BEFORE check also refuses up front when another visible row holds the SKU. This covers grandfathered duplicates, which have exactly one owner each from the backfill (lowest id).
  - When an owner loses its SKU (SKU change or retirement), ownership passes to another active holder; otherwise it is released.
  - `retailer_sku_owners` is written only by these triggers; service_role can only read it.
- **Rollback:** `restore_retired_retailer_offer(event, reason)` restores exactly the prior `url_status`, SKU and record, once per event, and is ledgered.
  - It is refused if the record has since received another offer from that retailer (one offer per record and retailer).
  - The restored row rejoins its SKU as a grandfathered duplicate; the keeper keeps ownership.

## Independent owner identification (strong tier only, re-derived in the database)
- **Dunnes / SuperValu SKU:** the latest observation for `(gtin, store)` must be strong tier, at most 14 days old, and resolve exactly this SKU from an active Tesco offer on the keeper's record whose own Tesco SKU is unshared.
- **Tesco SKU:** the latest strong observation for the page's GTIN (origin SKU = this Tesco SKU), at most 14 days old, must resolve a Dunnes/SuperValu SKU held by exactly one active row on the keeper's record.
- **Review-tier evidence is not accepted by this policy version.** A review-tier path needs AI evidence that is independently verifiable and bound to the observation and SKU (e.g. a ledgered model-assessment row referencing the observation id, the SKU and the hashed capture). It is future work in a separate migration.
- **Refused as ambiguous:**
  - any current resolution of the same evidence that lands on the duplicate's record;
  - a latest pair review (exact_product or comparable_alternative) involving the duplicate;
  - a live Tesco first-price approval on the duplicate;
  - a keeper that isn't `resolved`;
  - offers that aren't the same retailer SKU on different records.

## Record slot: why retirement clears `product_id`
Production has `UNIQUE (product_id, store)`: one offer per record and retailer. If the retired copy kept its `product_id`, the wrong record would be blocked from ever receiving its correct offer from that retailer:
- the constraint blocks any insert;
- `attach_barcode_supervalu_offer` and `attach_review_supervalu_offer` refuse with "record already has a SuperValu offer";
- `onboard_barcode_tesco_offer` refuses with "target record already has a Tesco offer";
- the TS planners hold with `record_has_supervalu_offer` / `target_has_tesco_offer` / `canonical_has_dunnes_offer`;
- the Dunnes discovery `ON CONFLICT (product_id, store)` upsert would hit the frozen retired row.

These are real cases. In 3 of the 4 strong retirements planned today the "wrong" record is a distinct real product that should get its own offer from that retailer:

| Retired copy's record | Correct offer it should later receive |
|---|---|
| Hellmann's Light Mayonnaise Squeezy 430ml | its own Dunnes Light SKU (not Lighter Than Light) |
| Fairy Skip The Soak Fresh Power Spray 500ml | its own SuperValu Fresh SKU (not Lemon) |
| Aquafresh Complete Care Whitening 75ml | its own SuperValu Whitening SKU (not Original) |

The fourth wrong record is the generic "Spray Oil", which holds a Frylight SKU.

How `product_id := null` resolves this:
- `store_products.product_id` is nullable in production (the PostgREST schema lists only id, store and store_product_name as required), and no rows are null today.
- NULLs never collide in `UNIQUE (product_id, store)`, and every per-record check reads `product_id = <record>`. So every existing guarded attach, onboarding and discovery path works unchanged on the wrong record, and no guarded function had to be redefined. The test shows Dunnes discovery creating the record's correct offer next to the retired row.
- The record association is kept in the ledger. Price observations stay attached to the retired row (by `store_product_id`), so they no longer show under the wrong record. They were the other product's prices.
- `tesco_internal.reopen_links` (fired by `links_on_offer_change`) is null-safe. It reopens verified links of the wrong record, and for Tesco rows the links of that Tesco SKU, including the keeper's; measure this in the Tesco tranche.

## Changes after review (13 Dec)
1. **Concurrency:** the `retailer_sku_owners` primary-key claim (above), with a regression test. PGlite is single-connection, so the test reproduces the race state deterministically: a committed claim the up-front check cannot see is still refused, and nothing is written.
2. **Strong tier only:** `retire_duplicate_retailer_offer` no longer takes a model-assessment argument, and refuses review-tier evidence. The planner reports review-tier claims as `review_tier_not_accepted`.
3. **Frozen price history:** updates and deletes of a retired row's observations are refused, in addition to inserts and re-pointing.
4. **Record slot:** retirement clears `product_id`, and restore checks the slot is free.

## Tests
- `src/lib/retailer-offer-retirement-sql.test.ts` has 12 tests (PGlite). They run against the real `finalize_store_scrape_product` (Dunnes/SuperValu price writer), `select_store_products_for_refresh`, `trusted_retailer_offers`/`latest_prices`, `finalize_dunnes_discovery_product`, and the barcode and pair-review ledgers. They cover:
  - retirement and history kept;
  - exclusion from current prices and refresh;
  - writers cannot price or update a retired row;
  - discovery creates the correct offer for the freed slot;
  - no new duplicates, plus the race backstop;
  - owner backfill and hand-off;
  - frozen price history;
  - every refusal, including review tier;
  - the Tesco rules;
  - rollback once, refused while the slot is taken;
  - the append-only ledger;
  - role grants.
- `src/lib/duplicate-offer-retirement.test.ts` has 6 planner tests.

## Dry run (13 Dec 2026, read-only, strong tier only)
| Store | Shared SKUs | retire (strong) | refused: review tier | refused: no barcode claim | refused: claim stale or origin inactive | other refusals |
|---|---|---|---|---|---|---|
| Dunnes | 57 | 1 | 4 | 38 | 13 | 2 positive pair on duplicate (incl. Avonmore Protein Gold Chocolate 100200789: not to be retired) |
| SuperValu | 64 | 3 | 2 | 51 | 8 | 0 |
| Tesco | 276 | 0 | 0 | 254 | 14 (stale or not strong) | 8 resolved offer shared, 1 keeper not active |

- Plannable now: **4 excess rows**, 3 of whose keeper records are priced at all three retailers.
- Of the 7 database refusals of 12 Dec, 6 are review tier and wait for the review-tier path or a strong observation.
- Evidence is the bottleneck. Read-only governed barcode capture is running for the copies with no current claim (343 SKUs) or a stale one (35): 294 Tesco GTINs, 187 of them from Tesco's own catalogue listing because the offer has no retained page. 85 targets have no GTIN source.

## Rollout
1. Preflight passed (owner, 13 Dec): no `url_status` CHECK. The migration still aborts by design if one exists.
2. Apply the migration (owner, ChatGPT Supabase route).
3. Dry run, then `APPLY=1 STORES=dunnes,supervalu LIMIT=…` (strong plans only).
4. Run the machine pair run, then measure the net change in fully verified three-store products, not the number of rows retired.
5. Tesco plans after their Dunnes/SuperValu SKUs are unshared.

## Partial unique index (recurrence)
- `create unique index concurrently store_products_active_retailer_sku on public.store_products (store, store_sku) where store in ('tesco','dunnes','supervalu') and store_sku is not null;`
- Retired rows have a null SKU, so they are excluded.
- It can only be created after every remaining duplicate is retired or resolved; 397 shared SKUs remain today.
- Until then `retailer_sku_owners` gives the same guarantee for new rows and SKU changes (concurrency-safe), and grandfathers existing duplicates.
- Add the index as a later migration once `select store, store_sku from store_products where store in (...) and store_sku is not null group by 1, 2 having count(*) > 1` returns no rows. `retailer_sku_owners` can then be kept or dropped.
