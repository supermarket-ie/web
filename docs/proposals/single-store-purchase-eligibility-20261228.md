# Single-store purchase eligibility (PR 2a)

Status: **approved design, implemented in PR 2a for the library and the homepage example only.** ShopBuilder and
the weekly shop follow in PR 2b; agent proposals and saved lists follow in PR 2c. Cross-retailer comparison
policy, pair reviews, verified savings and every SQL object are unchanged.

## Approved policy decisions (owner, 28 Dec 2026)

1. Generic requests may use retailer own-label products when the requested product, pack, quantity and
   material attributes are satisfied.
2. Explicit product selection is respected, subject to trusted mapping, freshness and hard constraints.
3. A different brand from an explicitly requested brand requires acceptance.
4. Unrequested material attributes (organic, free-range, light, low-fat, materially different variants) require
   confirmation. An explicitly requested attribute or welfare requirement is never silently downgraded.
5. Different pack sizes require confirmation, with actual whole-pack quantities and costs.
6. Dietary and allergen constraints require reliable positive product-specific evidence. Suitability is never
   inferred from titles or from the absence of a conflicting keyword. Acceptance never overrides them.
7. The confirmed subtotal is displayed prominently. A separate conditional total is shown only where every
   remaining alternative has a current trusted price and accepting them would complete the basket, labelled as
   conditional on acceptance.
8. Weekly shop: purchase totals will be separate from verified comparison totals (PR 2b, not this PR).
9. Unresolved shared-SKU identity conflicts fail safely towards ambiguity. Shared SKUs are not assumed to be
   wrong, and are not included merely to improve coverage.
10. Cross-retailer comparison policies and verified savings are preserved. A purchase-eligible product never
    automatically becomes an exact cross-retailer match.

## Implementation (PR 2a)

| Module | Role |
|---|---|
| `src/lib/purchase-attributes.ts` | Deterministic title readers: organic, free-range, fat level, flavour/variant words, cheese maturity, registry brand, pack (count and measure read separately), product fingerprint. |
| `src/lib/purchase-eligibility.ts` | `purchaseEligibility(request, offer, { now, sharing })` and `matchProduct`. Pure; reads only the request, the one offer and that offer's SKU-sharing facts. |
| `src/lib/retailer-sku-sharing.ts` | Read-only: which catalogue records hold each retailer SKU (all `store_products` rows with a record, any `url_status`, as the existing shared-SKU guards count). Fails closed. |
| `src/lib/homepage-shop-example.ts` | Builds the example from purchase decisions for one retailer; integer cents; conditional total rule. |
| `src/lib/homepage-example-snapshot.ts` | Snapshot refresh now reads prices and SKU sharing together; either failing keeps the previous snapshot. |

### Outcomes

| Outcome | Counts in confirmed subtotal | Homepage wording |
|---|---|---|
| `eligible` | yes | normal line; "Own brand" when own-label |
| `eligible_selected` | yes | (not used on the homepage yet) |
| `needs_acceptance` | only once accepted | "Needs your approval: …", amount shown as "€x if approved" |
| `incompatible` | never | "Not included: …" |
| `unpriced` (`missing` / `expired`) | never, never zero | "Not included: no current price / price too old" |
| `ambiguous` | never | "Not included: … cannot confirm it yet" |

An accepted alternative is bound to the retailer product id, its fingerprint (normalised title, pack, attributes)
and the whole-pack count. A different product, pack or count invalidates it; a price change does not.

### Rule order

1. Missing, non-positive or expired (> 7 days, or future) price: `unpriced`.
2. Dietary or allergen constraint without positive product-specific evidence: `ambiguous` (cannot be selected or accepted).
3. SKU sharing not checked: `ambiguous`. Another record holding the SKU that describes a different product:
   `ambiguous` (`shared_sku_conflict`). Records that all describe the same product are accepted.
4. Explicit selection: `eligible_selected`, unless an explicit organic/free-range/fat requirement is contradicted
   (`incompatible`) or the product changed since selection (`needs_acceptance`).
5. Otherwise `matchProduct`: a stated contradiction of the request is `incompatible`; an unrequested or
   unconfirmed material difference is `needs_acceptance`; otherwise `eligible`.

### Known limits

* Attribute detection is title-based. Words not in the readers (for example a new welfare label) are not
  detected; the defaults are conservative (a stated pack or attribute on one side only needs acceptance).
* No offer carries structured dietary evidence today, so every dietary constraint is currently unconfirmable.
* SKU sharing is read for the example's offers only (a handful of SKUs per refresh).

## Homepage fixture: expected per-line eligibility

| Line | SuperValu product | Outcome |
|---|---|---|
| Fresh Whole Milk 2L ×2 | SuperValu Fresh Irish Whole Milk (2 L) | eligible (own brand) |
| Carrots 1kg | SuperValu Carrots (1 kg) | eligible (own brand) |
| Basmati Rice 1kg | SuperValu Basmati Rice (1 kg) | eligible (own brand) |
| Fairy Max Power Lemon 660ml | same brand and pack | eligible |
| Colgate Cavity Protection 75ml | same | eligible |
| Andrex Complete Clean (4 Roll) | same count | eligible |
| Kerrygold Salted Butter 400g | same brand and pack | eligible |
| Kilmeaden Fully Mature White Cheddar 200g | Kilmeaden Fully Mature White Cheddar Block (200 g) | eligible **unless** its SKU is also held by a record describing a different product (see below) |
| Weetabix 24 Pack | Weetabix 24 Pack (430 g) | eligible (same count; the weight is extra information) |
| Onions 1kg | SuperValu Organic Onions (1 kg) | needs acceptance (organic not requested) |
| Broccoli | SuperValu Broccoli (350 g) | needs acceptance (request names no pack) |
| Chopped Tomatoes 400g ×2 | SuperValu Chopped Tomatoes (400 g) | eligible (own brand) |

Without a shared-SKU conflict this gives 10 of 12, a €32.80 confirmed subtotal and €36.35 if both alternatives
are accepted (computed in tests, not hardcoded).

### Kilmeaden cheddar under policy 9

The SuperValu cheddar SKU is held by two catalogue records: "Kilmeaden Fully Mature White Cheddar 200g" (this
example) and "Kilmeaden Mature White Block Cheddar Cheese 200g". The retailer title says "Fully Mature".
"Mature" and "Fully Mature" are different grades, so the second record describes a different product: the
mapping conflict is unresolved, and the line is `ambiguous` until the duplicate is resolved (the
duplicate-offer retirement work). With current data the homepage therefore shows 9 of 12, €29.05 confirmed,
two alternatives awaiting approval, one product not included, and **no** conditional total, because accepting
the two alternatives would not complete the basket. If the duplicate record were the same grade, the line would
be eligible.

## Impact on later PRs

| Surface | PR | Plan |
|---|---|---|
| ShopBuilder | 2b | Per-store purchase totals and accept/decline per line; comparison labels as a separate badge. |
| Weekly shop | 2b | Separate "your shop at X" purchase total; never ranked by purchase totals. |
| Compare page | none | No change. |
| Agent proposals | 2c | Additive `purchase_total` / `needs_acceptance_lines`; `verified_exact_total` and "cheapest" wording unchanged. |
| Saved and returning lists | 2c | Persist selected product and acceptances with fingerprints; re-evaluate on return. |

## Risks

* Title-based attribute detection is incomplete; defaults fail towards acceptance or ambiguity.
* Two meanings of "total" on one screen: the homepage labels the figure "Confirmed subtotal" and states it is
  not a comparison between supermarkets.
* SKU-sharing data changes with the duplicate-offer retirement; the homepage result changes with it.
