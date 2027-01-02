# Supermarket.ie — Canonical Project State

## Workspace location (operational)

- **Since 28 Nov 2026 the working copy is at** `/Users/paulkinlay/Library/CloudStorage/Dropbox/Documents (Selective Sync Conflict)/Projects/web`.
  The old `/Users/paulkinlay/Dropbox/Mac/Documents/Projects/web` no longer exists, and shell calls that default to it hang. Quote the path: it contains spaces and parentheses.
- Private operator helpers (never committed): `~/smie-private/sv-tesco-pilot-20261117/`.

## 2 January 2027 — Consumer UI v1 preview: Creative review 02 assets, #476 integrated locally, homepage refinement (branch `feat/supermarket-consumer-ui-v1`, not merged, not deployed)
- Assets (owner-approved, Creative V2): six brand SVGs imported byte-for-byte (`scripts/brand/import-official-logo.mjs`, new sha256s); `BrandLogo` now renders the files directly at their natural 1300x212 / 280x196 ratio (inline geometry JSON removed). 17 forest outline icons in `public/visual-assets/outline`; `OUTLINE_ICONS` holds the 12 manifest keys plus five outline-only icons (broccoli, onions, eggs, tinned tomatoes, breakfast cereal) with explicit mappings in `OUTLINE_ONLY_ICONS` (known listed category, exclusions first, no generic keywords, ambiguity gives none; checked against the 16 Nov export). Four department banners (`DEPARTMENT_BANNERS`, 480/960 WebP from the supplied `banners.sh`; masters and the 1920 proof stay private in `~/Developer/smie-creative-review-02/masters` with SHA256SUMS).
- PR #476 (single-store purchase eligibility) is merged INTO THIS PREVIEW BRANCH ONLY for integration testing; #476 stays open and independent. `PROJECT_STATE.md` conflict resolved by keeping both histories. `fromHomepageExample` maps the #476 model (included, needs_acceptance, excluded/ambiguous, unpriced) and takes line reasons from `lineNote`. Fixture A is now the 18 Dec data through the merged builder (matches fixture C); the old 7-of-12 / €24.71 figures were the pre-#476 behaviour.
- Example shop: first three confirmed products, a breakdown derived from the lines ("Counts all N confirmed products... Not counted: X need your approval; Y not confirmed yet"), neutral styling for unresolved and excluded lines (red is reserved for errors), "Verified at other stores" shown only when the unchanged comparison policy says exact, and a one-store disclosure. Local test data (`STUB_SCENARIO=live-28dec`, now the default in the harness) gives 9 of 12, €29.05, 2 needing approval, 1 unresolved (Kilmeaden cheddar SKU shared with a "Mature" record); the figures are computed by the builder, never hardcoded.
- Homepage: compact guest agent presentation (`HomePlanner compact`): headline, one-line expandable entry, green "Build my list" button, three chips, four trust statements. The duplicate heading, status line, marketing paragraph and four-card grid are gone from the initial state. Conversation, APIs, sign-in continuation, telemetry and error handling are unchanged; submitting expands the existing conversation view. Department section moves up (first artwork visible at 1440x900), artwork drawn 15% larger without cropping, larger headings, desktop pills removed (header row serves md+; phones get a swipe strip in the hero), headline fixed to two lines at tablet widths, mobile page about 25% shorter (5,125 to 3,868 px at 390).
- Checks: `scripts/ui-v1/homepage-review.mjs` (56 checks at 390/768/1024/1280/1440 incl. pixel collision and crop tests, real-scroll sticky header); 25/25 production-mode e2e; 150 test files / 1,980 tests; tsc, lint 0 errors, behavioural gate. Not verified: production data (AWS SSO expired), original mockup proportions (mockup file not available to the agent).

## 31 December 2026 — Consumer UI v1 production-readiness assessment (no production change)
- Not ready for customer rollout. The preview is presentation-only. Its list entry is a keyword match, not the agent. Basket, saved lists, household, dashboard and shopping mode use browser storage. The example defaults to fixtures. Receipt and WhatsApp are simulated. Preview routes are refused in production by design, and no rollout mechanism exists yet.
- Blockers: (1) #475 baseline release still waiting at the `aws-prod` gate (run 52277222256) plus the SNS drift choice; (2) a rollout mechanism (`UI_V1_MODE` off/internal/percent/on, `proxy.ts` rewrites, internal allowlist, bots on the current UI); (3) the new hero must host the existing `HomePlanner` agent and keep `PlanPage` for signed-in users; (4) catalogue pagination (full catalogue = 6.5 MB, 48k DOM nodes on `/browse`) and SEO parity (metadata, canonicals, JSON-LD, corrected-name redirects, ISR); (5) demonstration and fixture paths removed; (6) production header, footer, cookie banner and GA; (7) Add / Make-yours hand off to the existing shop-draft and agent flow; (8) internal validation on live data; (9) minimum alarms, metric filters, funnel events and a client error beacon (needs Terraform approval and a confirmed alert email).
- Recommended Phase 1: new homepage around the agent, new catalogue, search and product detail, illustrations and logo, behind the flag. Defer basket and approvals (Phase 2, server persistence), household, dashboard, shopping mode, receipt and WhatsApp. About 10 engineer-days. Earliest safe dates: internal validation Fri 8 Jan 2027; 5% cohort Tue 12 Jan; full rollout no earlier than Tue 19 Jan.
- Homepage example (local stub via the #475 path): a warm task keeps its snapshot through failures; a cold task during an outage shows the honest "unavailable" state; recovery about 30 s. The €32.80 / 10-of-12 example needs unmerged PR #476; `main` shows €24.71 / 7-of-12.
- Brennans Super Bread is pinned as unclassified by tests until its variant is verified.

## 30 December 2026 (later) — Consumer UI v1 preview: homepage rebalance, three asset families, coverage and image-URL assessment (branch `feat/supermarket-consumer-ui-v1`, not merged, not deployed)
- Homepage (preview only): balanced two-column hero, larger headline ("Get next week’s / shop ready."), compact auto-growing list entry, example shop shows 3 rows by default (rest under expansion; retailer selection, checked date, coverage, confirmed subtotal, alternatives and conditional total unchanged), "Make this shop yours" inside the first 1440/1280 desktop viewport, four featured department banner slots (4 columns desktop, 2 mobile) plus links to all departments. No branch selectors.
- Asset families (`src/lib/visual-assets`): (1) DEPARTMENT_BANNERS for full-colour department compositions (3:2, cover); (2) catalogue illustrations (manifest) and verified photography (PRODUCT_ASSETS); (3) OUTLINE_ICONS for bespoke green outline SVGs, used first in compact rows (basket, lists, shopping mode, receipt, dashboard). Slots 1 and 3 are empty until artwork is supplied; the 12 illustrations are retained.
- Other preview refinements: receipt review cards with separate Paid/Today amounts on mobile and correction actions (confirm, choose a different product with a current price, remove/undo); dashboard leads with repeat shopping and a week-on-week section; empty "products to consider skipping" and "price history" panels removed; mobile basket keeps its subtotal fixed above the bottom navigation. Pricing, matching, approval and subtotal logic unchanged.
- Coverage (16 Nov snapshot, read-only): `scripts/assets/illustration-candidates.ts` defines visually consistent categories with catalogue-category guards (e.g. flavoured water separate from fruit). Shopping-list frequency uses the 2,364 list lines in the same export (12 illustrations cover 13.7% of list lines). Reports: `scripts/assets/illustration-coverage.ts`, `scripts/assets/image-url-assessment.ts`.
- Image URLs (read-only, no downloads): 1,624 SuperValu CDN (1,579 carry the product's own SuperValu SKU; 41 differ; 4 point to another product's SKU), 98 Open Food Facts (83 barcode = EAN; 15 placeholder barcodes). Origin: the March 2026 scraper stored retailer og:image values; Open Food Facts origin is outside the repo. No documented usage permission for retailer images (SuperValu terms not retrievable); none are displayed.
- Validation: 1,872 unit tests; 85/85 browser checks; 18/18 real mobile-scroll checks (sticky header, fixed bottom nav, fixed totals); axe 0 over 128 page checks; no overflow 320-1440 px.

## 30 December 2026 — Consumer UI v1 preview: approved product illustrations and official logo (branch `feat/supermarket-consumer-ui-v1`, not merged, not deployed)
- Scope: preview routes under `/preview/ui` only (404 unless `SMIE_UI_PREVIEW=1` and `APP_ENV` is development/preview). No production page, pricing, comparison or identity code changed.
- Illustrations: 12 owner-approved representative illustrations, selected by `src/lib/illustrations/match.ts` from `src/lib/illustrations/manifest.json` (approved scopes, whole-word include/exclude rules, category guard; uncertain names get a neutral fallback). Image order: verified authorised photograph, then illustration (labelled "Illustration"), then neutral category symbol. Retailer `image_url` values remain unverified and are not shown.
- Boundary: illustration matching is presentation only; a unit test fails if anything outside image components/preview imports it, so it cannot influence identity, comparison, pack size or substitution.
- Asset storage (owner decision): masters stay OUTSIDE the repo in the backed-up Dropbox library `supermarket-ie-asset-library/product-illustrations/` with `SHA256SUMS`; Git holds the manifest (with sha256 per master) and WebP derivatives in `public/illustrations/products/` (catalogue 480 px all under 60KB). No Git LFS. Regeneration: `scripts/assets/README-illustrations.md`.
- Logo: the owner's official SVG handoff (29 Dec 2026; forest #003B10, lime #72D000, mint #E0FFD9) is imported unchanged into `public/brand/smie-*.svg` by `scripts/brand/import-official-logo.mjs` (sha256-checked); `BrandLogo` draws the same paths (pixel-identical). The earlier redrawn logo and its generator were removed.
- Coverage (snapshot of 16 Nov 2026, 2,462 products): 0 verified photographs, 128 (5.2%) covered by the 12 illustrations, 2,334 fallback. Live figures: `npx tsx scripts/assets/illustration-coverage.ts --live` (read-only). No reliable shopping-frequency data was available to rank the next categories.
- Validation: 1,846 unit tests passed; 85/85 browser checks; axe 0 issues; no overflow 320-1440 px. Visual review PDF kept privately (not in repo).
- Product photography (30 Dec check): no authorised or licensed photography source exists in the repo, schema or local data. `products.image_url` is the only image field (16 Nov snapshot: 1,624 SuperValu CDN URLs, 98 `images.openfoodfacts.net` URLs); Tesco catalogue captures also carry Tesco CDN image URLs. Retailer images have no licence. Open Food Facts photos are CC BY-SA (attribution + share-alike; packaging design and trademarks not covered), and `.net` is not the main `.org` host. None are displayed.
## 28 December 2026 — Single-store purchase eligibility, PR 2a (library + homepage only; not merged or deployed)
**Owner-approved policy (28 Dec):** own-label satisfies a generic request when product, pack, quantity and material attributes match; explicit selection respected subject to trusted mapping, freshness and hard constraints; a different brand from a requested brand, unrequested organic/free-range/light/low-fat/variant, and different packs need acceptance (whole-pack quantities and costs); dietary/allergen constraints need positive product-specific evidence (titles never count; acceptance never overrides); unresolved shared-SKU conflicts fail towards ambiguity; cross-retailer comparison and verified savings unchanged. Design: `docs/proposals/single-store-purchase-eligibility-20261228.md`.
**Implementation:** `purchase-attributes.ts` + `purchase-eligibility.ts` (pure; reads only the request, one offer and that offer's SKU sharing), `retailer-sku-sharing.ts` (read-only `store_products` read, fails closed). The homepage example now uses purchase eligibility; the snapshot refresh reads prices and SKU sharing together. `comparison-policy.ts`, `weekly-shop.ts` totals, ShopBuilder, weekly shop, compare, agent and saved lists are unchanged (PRs 2b/2c).
**Homepage result (live-shaped data, 28 Dec):** 9 of 12 confirmed, €29.05, organic onions (€1.80) and broccoli 350 g (€1.75) need approval, Kilmeaden cheddar not included, no conditional total. The SuperValu cheddar SKU is also held by the record "Kilmeaden Mature White Block Cheddar Cheese 200g"; "Mature" and "Fully Mature" are different grades, so the mapping conflict is unresolved (policy 9). Without that duplicate the same rules give 10 of 12, €32.80, €36.35 if both are accepted.
**Detection gaps closed for this path:** organic, free-range, fat level (whole/semi-skimmed/skimmed/low-fat/light), cheese maturity, flavour words, count-plus-weight packs ("Weetabix 24 Pack (430 g)"). Not detected: welfare labels outside the list; no offer carries structured dietary evidence yet.

## 26 December 2026 — Homepage example basket: subtotal reconciliation, cached server-rendered snapshot (branch `feat/homepage-example-integrity`, not deployed)
**Root cause of the 18 Dec €36.35 vs €24.71 discrepancy:** `buildHomepageExample` printed a line amount for every retailer offer that existed, while `weeklyShopTotals` excluded offers whose comparison type is `not_comparable` (or a different pack) from the subtotal. Reproduced read-only against live `latest_prices`: the five excluded lines (milk €4.50, rice €1.59, onions €1.80, broccoli €1.75, tomatoes €2.00) sum to exactly the €11.64 gap. All five are SuperValu offers judged different from the other retailers' products by the deterministic own-label/variant rules (no pair reviews are passed on the homepage). No other cause found.
**Fix:** one eligibility decision, `offerExclusion` in `weekly-shop.ts`, drives both the visible line amount and the subtotal; money is integer cents; an excluded or unpriced line shows "Not in subtotal" and a reason, never an amount or a zero. The builder throws if lines and the shared calculation disagree by a cent. Each included line carries its basis (verified exact, similar, unverified, single-retailer).
**Coverage UI:** retailer, "N of M items priced", excluded count and reasons, "Prices checked <date>" (oldest included observation; "Oldest price checked" when dates differ), "Example shop total" only when complete, otherwise "Priced items subtotal", plus a line stating the subtotal covers all items including those under "See the rest of this shop".
**Snapshot/refresh (`homepage-example-snapshot.ts`):** process-local stale-while-revalidate store, no new infrastructure and no migration. One narrow `latest_prices` read (the 12 canonical ids, at most 48 rows, `getLatestPricesForProducts`) replaces the full-catalogue read for this section. Fresh 10 min (+/-10% jitter), stale warning after 30 min, never shown after 2 h or once any included price passes the 7-day trusted-price expiry. Single flight per process; failure backoff 30 s doubling to 5 min; 8 s refresh timeout; cold first render waits at most 2.5 s (measured from refresh start) then renders a clear unavailable state. A candidate is built, validated (reconciliation, counts, expiry) and swapped in as one object; an empty or invalid candidate never replaces a valid snapshot. Each ECS task refreshes independently from the same source, so instances differ only by refresh timing. Suspense and the "Checking prices" fallback are removed.
**Verification:** new tests (integrity, snapshot, rendering). Local `next build` + `next start` against a stub Supabase with live-shaped fixtures: server HTML with JS disabled contains the priced basket; fail/slow/empty/partial dependency modes render bounded states. Nothing deployed; production verification is still required after rollout.
**Offer uniqueness (checked 26 Dec):** `latest_prices` is one row per retailer offer (`distinct on (store_product_id)`) and production has `UNIQUE (product_id, store)`; live read-only check of all 5,250 rows found 0 products with more than one offer per retailer. `getLatestPricesForProducts` still treats any such duplicate as ambiguous (no row used, never "the first") and orders deterministically. Shared retailer SKUs (105 in `latest_prices`, PR #474) are a different issue and are not filtered here: two homepage offers sit on shared SKUs (SuperValu Kilmeaden cheddar, both records the same 200 g block; Dunnes milk, not the selected retailer).
**Open follow-up:** the homepage classifies with no pair reviews, so most included prices read "not yet verified against another store" and own-label items are excluded even though a one-retailer basket could use them. Using `getCurrentPairReviews` would change this; deliberately not done here (no policy change).
## 12 December 2026 14:00Z — PR #472 released; migrations applied; 203-gap tranche 1: verified 332 → 395

**Release.** #472 squash-merged as `5a1a489` (post-merge `validate` green); image `5a1a489-prod`.
- Worker: `smie-prod-scheduled:23` and `smie-prod-sqs-consumer:23` (`image_tag_worker=5a1a489-prod`); web stays `1681354-prod`.
- Collector: `smie-prod-tesco-apify-collect:26` registered from `:25` with only the image changed; both renewal schedules (03:40, 15:40 UTC) now run `:26` (this PR bumps the `tesco-apify.tf` pin; already applied with `tofu apply`). Fix B therefore takes effect from the next renewal run; its first-price effect is not yet measured.
- Review one-off task definition `smie-prod-oneoff-review:4` (role `smie-prod-task`, Bedrock access) registered from `:3` with only the image changed. AI review runners must use this family: on `smie-prod-scheduled` (worker role) Bedrock returns `Forbidden` and every case holds as `ai_unavailable`.
- The SNS alert email subscription was re-created by the 11 Dec worker apply and is still PendingConfirmation.

**Migrations applied by the owner (ChatGPT Supabase route, 12 Dec) — do NOT reapply:** `20261212090000_machine_approval_brand_key.sql` and `20261212100000_tesco_own_label_detach.sql`, both recorded in migration history. Verified read-only: `brand_key` gives colmans/colmans, abrakebabra/abrakebabra, nescafe vs azera; `/rpc/detach_tesco_own_label_offer` is exposed.

**Fix A applied:** `scripts/tesco-own-label-detach.ts` dry run then `APPLY=1` on `classified-det94.json`: 6 detached, 1 held (`not_tesco_own_label`), 0 refused; 6 `catalogue_repairs` rows of kind `detach_tesco_own_label`. Detached: Tesco Smoked Paprika 48G, Toasted Sesame Oil 250Ml, Beef Stock Cubes 10 Pack, Double Cream 250Ml, Mild Chilli Powder 50G, Fruit Shortcake Biscuits 200G. The branded records still need Tesco onboarding (Schwartz Smoked Paprika, Lakeshore Sesame Oil, Oxo Beef Stock, Avonmore Double Cream, Schwartz Mild Chilli, McVitie's Fruit Shortcake).

**190 review-tier resolutions on existing offers** (`scripts/barcode-review-accept-existing.ts`, two chunks of 95 on `oneoff-review:4`, dry run then `APPLY=1`): **106 accepted**; held: structural 35, material word missing 12, material word extra 11, AI uncertain 11, AI rejected 1, AI unavailable 2, not found at review tier 4, excluded category 1; database refused 7 (`offer SKU is shared`: the retailer SKU is on more than one record). For those 7 the review observation was inserted before the refusal; no association was accepted.

**Machine pair run** (`APPLY=1 CAPTURE=1`): 182 approved (Dunnes–Tesco 36, SuperValu–Tesco 85, Dunnes–SuperValu 63), 2 rejected; brand refusals fell from 17 (8 Dec) to 2, and both remaining are Nescafé vs Azera (correctly refused: parent brand vs sub-brand).

**Result (cohorts 12 Dec 13:58Z):** fully verified three-retailer **332 → 395**; active approvals 1,959 → 2,141; verified priced pairs 1,624 → 1,806; products with a verified priced pair 959 → 1,015. Three-priced but unverified 203 → 140; Dunnes + SuperValu priced with Tesco offer but no fresh Tesco price 502; two-retailer no third 679 (SuperValu 267, Dunnes 308, Tesco 104).

**Next:** onboard the 6 branded records; resolve the 7 shared-SKU duplicates; measure fix B on the next renewal/first-price run; then the missing-Tesco-price cohort (502) and the two-retailer cohort (679).

## 11 December 2026 — Identity policy fixes (owner-approved) and the 203-product verification gap

**Baseline (11 Dec 20:59Z, recomputed):** 3,896 canonical records; 535 with fresh prices at all three; **332 fully verified**; 203 three-priced but unverified; 510 with fresh Dunnes + SuperValu prices and a Tesco SKU offer but no fresh Tesco price; 671 priced at two retailers with no offer at the third (Dunnes 307, SuperValu 267, Tesco 97). Active pairs 1,960.

**PR #470 in scheduled production:** daily captures due 259 (9 Dec) → 53 → 44 (11 Dec); only 12 active Dunnes/SuperValu sides (all strong tier) have evidence older than 10 days; review-tier sides are refreshed. 32–48 captures a day are "not proven" (retailer title no longer equals the reviewed title): those pairs expire and need re-review.

**Owner-approved fixes (`docs/proposals/tesco-identity-decisions-20261206.md`), this PR:**
- **C. Brand spelling** — migration `20261212090000_machine_approval_brand_key.sql`: `public.brand_key()` (NFKD, lower case, non-alphanumerics removed); `record_machine_pair_approval` additionally accepts equal brand keys. Stamped identities unchanged, so existing approvals and the sticky identity_changed rule are unaffected. Tests (`machine-approval-brand-key-sql.test.ts`): COLMANS/Colman's, ABRA KEBABRA/Abrakebabra, NESCAFE/Nescafé, ROWNTREE'S/Rowntrees approved; Azera/Nescafe, Kerry/Kerrygold, Batchelors/Heinz refused; an approval made before the migration keeps its status and identity.
- **A. Own-label Tesco detach** — migration `20261212100000_tesco_own_label_detach.sql`: separate function `detach_tesco_own_label_offer` (policy `tesco-detach-own-label-v1`); `detach_tesco_offer` unchanged and still refuses own-label. Requires a Tesco own-label offer bound to its own retained evidence (≤ 30 days, complete identity), branded SKU-bearing Dunnes AND SuperValu offers on the record and no own-label peers, no positive pair decision. New record named from the Tesco page; prices/receipts/evidence move with the offer; `catalogue_repairs` kind `detach_tesco_own_label`. App policy `src/lib/tesco-own-label-detach.ts` requires classifier category `tesco_association`. Runner `scripts/tesco-own-label-detach.ts` (dry run 11 Dec on the 94 held: 6 planned, 1 held as branded).
- **B. First-price peer forms** — `src/lib/tesco-hold-reentry.ts`: `normalized()` strips accents (NFKD + combining marks). `pairSupportedPeerReasons` reconciles `peer_title_unsupported`, `peer_brand_conflict` (same brand forms), `peer_pack_conflict` (ONLY SuperValu `N Pack (M unit)` with N = Tesco count and N × M = Tesco total) and `peer_pack_missing` (same count) ONLY when the peer has an ACTIVE `machine:barcode-exact-v1` pair with this Tesco offer (`strongExactPair`, set in `attachFreshPeers` from the selector's active pair status). Review-tier pairs never qualify; variant, count, barcode and freshness reasons never reconciled. Full suite 1,695/1,695.

**The 203 gap:** 198 lack an active Dunnes–SuperValu pair because no barcode association links the offers. 159 of the 165 gap Tesco offers without an observation were already captured on 7 Dec: Dunnes 53 strong / 83 review / 15 not found / 8 held; SuperValu 22 / 111 / 17 / 9. **190 review-tier resolutions point at the Dunnes/SuperValu offer already on the record**, but no route accepted review tier for existing priced offers. New runner `scripts/barcode-review-accept-existing.ts` (ECS; same checks as `supervalu-review-attach.ts`: fresh governed search at review tier for exactly the offer's SKU, SKU-bound capture, deterministic precheck, independent AI verified_exact; then `accept_barcode_review_association`, unchanged). The machine run's review policy then decides the pairs.

## 8 December 2026 11:30Z — Regression recovered; new retailer coverage pipeline

- **Released #470** on the worker image `548af14-prod` (`smie-prod-scheduled:22`, SQS consumer); web stays `1681354-prod`; collector stays `:25`.
- **Recovery run** (machine pairs, CAPTURE=1, CAPTURE_LIMIT=400, one-off): 260 due, 209 captured, 51 not proven. **120 pairs `suspended_no_recent_evidence` → `active`** (fresh SKU-bound captures; status rules unchanged), 3 new approvals, 17 app approvals refused by the database brand rule (see `docs/proposals/tesco-identity-decisions-20261206.md` §3). Active 1,864 → **1,987**. **Fully verified three-store 294 → 334** (338 on 7 Dec).
- Still `suspended_no_recent_evidence`: 86 pairs. Stale sides: 73 unpriced Tesco (all unproven, no comparison impact), 9 unpriced Dunnes/SuperValu, 6 priced Dunnes whose captures are refused (3 confirmed Dunnes title changes, e.g. "Magnum Ice Cream Sticks Mint 3x 100 ml" → "Magnum Mint Ice Cream Sticks 3x 100 ml"): need re-review, not a looser rule.

**Retailer coverage pipeline (policy `barcode-onboard-v1`, 23 Nov procedure):**

| Step | Frozen/Bakery/Household/Baby/Pets (7 Dec) | Health & Beauty (8 Dec) |
|---|---|---|
| Candidates (branded, GTIN, not in catalogue) | 2,693 (2,647 captured) | 2,621 (all captured) |
| Onboarded (new records) | 158 (23 strong at both retailers) | 107 (13 at both) |
| SuperValu attach (`barcode-repair-v1`) | 75 attached, priced 75/75 | 40 attached, pricing queued |
| Tesco evidence (self-evidence route) | 158 pages | 107, running |
| Dunnes attach (`dunnes-barcode-renewal` attach) | 82 confirmed and priced, 18 held (pack/multipack/title words) | next |
| Approve | 20 both-peer candidates → **19 approved** | next |

- One-off schedule **`smie-prod-tesco-first-price-20261208`** at `at(2026-12-08T14:20:00)` UTC (outside Terraform; deletes itself): collector `:25`, expansion + `APIFY_ALLOW_FIRST_PRICE=1`, the 19 approved offers, lease wait 60 min. A first attempt at 11:20Z requested nothing: the evidence pages were < 24 h old (per-URL exclusion).
- **Gap-cohort barcode observations:** 166 of the 167 three-priced but never-paired products had a GTIN on their own Tesco page (134 lacked `store_products.gtin`). Governed capture → 88 strong observations inserted (59 Dunnes, 29 SuperValu; append-only) → associations 1,897 → 2,208 (with onboarding).
- **Spend (8 Dec 11:30Z):** renewal $4.65 of $50 (Dec); growth $12.44 of $50; catalogue $25.78 of $50; Apify account cycle reset 8 Dec: $0.99 of $80.
- **Alert email:** still PendingConfirmation (recipient must confirm).

## 8 December 2026 — Verification regression: review-tier pairs never refreshed their Dunnes/SuperValu evidence

**Finding (owner check 10:49Z: fully verified 294, down from 338).** 185 pairs left `active` since 7 Dec 12:50Z: 180 `suspended_no_recent_evidence` (Tesco–Dunnes 93, Dunnes–SuperValu 62, Tesco–SuperValu 25), 4 `suspended_sku_changed`, 1 `suspended_identity_changed`. Stale side: Dunnes 131, Tesco 47, SuperValu 4. 122 of the 135 stale Dunnes/SuperValu sides belong to `barcode-review-ai-v1` pairs.
- All 71 stale Dunnes offers last had a product capture exactly 14 days earlier (the 23–24 Nov review-tier acceptance cohort). The daily machine-pairs capture stage (`scripts/machine-pair-approvals.ts`, CAPTURE=1) took its expected title ONLY from a strong-tier barcode observation; 63 of the 71 have only a review-tier observation, so they were never targeted, and every review-tier pair was bound to expire at 14 days. 3 more have a Dunnes title changed since the observation (exact-title capture rule: correctly held, need re-review); 5 unchanged titles (300/run cap).
- Daily runs: 7 Dec due 132, captured 92, 40 not proven; 8 Dec due 317, attempted 300, captured 261, 39 not proven.
- A capture is retained only if the SKU-bound product title EQUALS the expected title (`captureIdentityResponse`), and the database status rules still decide; neither changes.

**Fix (this PR):** `src/lib/pair-evidence-title.ts` `expectedCaptureTitle`: a strong association uses its strong observation, an AI-accepted review association (basis `ai_review`) its review-tier observation (newest match for the same GTIN, store and SKU). No change to the 14-day window, the exact-title rule, the status function or approval policies. Deployed via the scheduled (worker) image; recovery = the existing machine-pairs run with CAPTURE=1.

## 6 December 2026 (evening) — Released collector :25; detaches; machine refusals; catalogue onboarding under way

- **Released #468** as image `e22966e-prod`: collector `smie-prod-tesco-apify-collect:25` (only the image differs from `:24`); both renewal schedules run `:25` with `APIFY_PAIR_REFRESH_DAYS=10`. The SNS email subscription was re-created and is again **PendingConfirmation** (recipient must confirm).
- **Targeted collections (growth ledger):** 45 proven stale-pair offers: 17 accepted, 28 held; 40 proven offers whose retained page was an exact match (`scripts/tesco-retained-review.ts`, class `exact_match`): 35 requested (5 excluded by the selector), **16 accepted**, 19 held (mostly `ai_uncertain`). 26 unproven stale-pair offers: evidence capture selected 0 (no fresh peer at both retailers); left suspended because their Tesco side has no price.
- **Detach (`tesco-detach-v1`):** dry run planned 43; manual review found about 20 false positives where the record name equals the Tesco page title and only the structured brand differs (Bundys vs JOHNSTON MOONEY & O'BRIEN, Extra vs WRIGLEY'S, Tuc vs JACOB'S, Sussed vs SUCHARD, LoSalt vs LO SALT, ...), plus rounding (Wispa 47g vs 47.4g) and word order (Beanz). **Do not run the planned set unreviewed.** Applied 17 reviewed material contradictions: **14 detached**, 3 refused by the database (positive pair decision: Shines sardines, Blue Dragon oyster sauce, Biona sweetcorn). Input: `~/smie-private/.../retained-review-detach-reviewed-20261206.json`.
- **Machine matching (19:35Z):** 272 captures; app approved 20 pairs, database refused all 20 (`manufacturer brand contradiction or missing`). All 20 are the same product with brand spellings differing by apostrophe/space (Colman's vs COLMANS, Sarson's, Rowntree's, Abra Kebabra) or a sub-brand field. See `docs/proposals/tesco-identity-decisions-20261206.md` §3.
- **Measured 19:50Z:** Tesco 1,255 fresh; active approvals 1,867; verified priced pairs 1,621; **fully verified three-store 337** (333 at 18:45Z).
- **Catalogue:** Health & Beauty completed at Apify but its download failed (HTML error); 2,920 items recovered from the run's dataset and the reservation settled to the confirmed $5.23. Catalogue ledger $25.78 of $50. Candidates: 2,693 (Frozen, Bakery, Household, Baby, Pets) + 2,621 (Health & Beauty) in governed barcode capture; dry run on the first 450: 70 planned onboardings (13 with strong hits at both Dunnes and SuperValu).
- **Owner decisions needed:** `docs/proposals/tesco-identity-decisions-20261206.md` (own-label detach; first-price peer check vs active barcode pairs and accents; brand comparison in machine approvals).

## 6 December 2026 — Collector fix, identity-failure classification, pair-evidence refresh, catalogue expansion

**Reliability.** 3–6 Dec renewal runs all completed except **4 Dec 15:40Z**: an Apify 502 mid-batch paused the gate (transport safeguard, lease released), the staged items then reported `lease_lost`, which overwrote the transport stop, so the script started another batch into the paused gate and exited `apify_gate_unavailable` (15 unfinalised items, renewed next day). Fix: `finalise_lease_lost` keeps an earlier stop reason (`src/lib/tesco-apify-collection.ts`; regression test "transport pause keeps its stop reason"). 6 Dec 15:40Z run: 635 of 650 renewed, 0 expiring within 48 h; renewal ledger $3.60 of $50.
- The SNS email subscription (ops recipient) was never confirmed and AWS dropped it after 3 days; alarms currently notify nobody. Re-created on the next `tofu apply`; the recipient must confirm the AWS email.

**94 distinct deterministic identity holds** (3 Dec approval runs; "103" double-counted 9). `src/lib/tesco-held-classify.ts` (+ tests) classifies each from the held SKU's own Tesco page and the Dunnes/SuperValu offers on the same record, using the existing enrichment comparison plus symmetric variant words, brands from titles when the brand field is empty (known-brand lexicon, prefix only), and a catalogue lookup for the same product's Tesco SKU. Dossier: `scripts/tesco-held-dossier.ts`; runner `scripts/tesco-held-classify.ts` (both read-only).

| Root cause | Count |
|---|---:|
| Generic record grouping different products (Dunnes vs SuperValu are different brands) | 27 |
| Variant / formulation differs (e.g. Mr Muscle Foamer vs Gel) | 17 |
| No regular price on the Tesco page (temporary) | 16 |
| Insufficient title evidence (brand or pack not stated) | 15 |
| Pack differs or missing | 12 |
| Wrong Tesco SKU on the record (own-label Tesco SKU on a branded record) | 7 |
| All three retailers agree, record wrong | 0 |

- 4 of the 7 have the same branded product's Tesco SKU in the catalogue, unowned in production: Schwartz Smoked Paprika 40g 268589451, Lakeshore Toasted Sesame Oil 250ml 308855726, Oxo Beef Stock 12 Pack 71g 254881051, Schwartz Mild Chilli Powder 38g 257505263. **Blocked by policy:** `detach_tesco_offer` refuses own-label offers and `onboard_barcode_tesco_offer` refuses a target that already has a Tesco offer, so the wrong own-label offer can neither move nor be joined by the correct SKU. Needs an owner decision (own-label detach onto its own record), not a workaround.
- **Defect found:** an embedded `latest_prices(...)` resource on `store_products` joins the view by PRODUCT, not by offer, and returns another retailer's row. `tesco-held-dossier.ts` reads prices by offer id. `scripts/tesco-held-enrichment-review.ts` still uses the embed and its freshness flags are unreliable.

**29 distinct first-price peer holds** ("58" double-counted). None lacks a fresh peer price: all 29 have fresh Dunnes and SuperValu prices; the peer check rejects a peer as a different product. In 26 of 29 the Tesco offer already has an ACTIVE machine-approved exact pair (18 with both Dunnes and SuperValu). Causes: SuperValu multipack titles `N Pack (M g)` read as total M (14; ambiguous in general: Yakult 8 Pack (65 ml) is per unit, Weetabix 24 Pack (430 g) is total), accents dropped by `normalized()` (Niño → "ni o"; Sicín Sásta, Saclà) and company-name brand forms (Ballymaloe Foods, Carroll's of Tullamore, John McCambridge) (11), word order/abbreviation (4). Changing the first-price peer check is an identity-safeguard change: proposal only, not applied.

**Pair approvals 1,883 (2 Dec) → 1,823 (6 Dec 13:10Z).** Of 1,908 positive pairs: 71 `suspended_no_recent_evidence`, 11 `suspended_sku_changed`, 3 `suspended_identity_changed`. All 71 stale sides were Tesco offers with no current price (never renewed; outside the 7-day lapsed window; first-price needs both peers). Targeted ordinary collection of the 45 proven ones (`:24`, 2 batches, growth ledger): **17 prices accepted**, 28 held (9 AI uncertain, 7 generic record, 5 measure, 3 unavailable, 1 product type, 1 brand); fresh pages restored **45 pairs to active**, 1 more pair moved to `suspended_identity_changed`. 1,867 active at 18:50Z. The 26 unproven ones: targeted evidence capture.
- **Systematic fix (this PR):** `src/lib/tesco-pair-evidence-refresh.ts` + `APIFY_PAIR_REFRESH_DAYS` (schedule: 10) / `APIFY_PAIR_REFRESH_MAX_BATCHES` (4) in renewal runs: one fresh Tesco page for unpriced Tesco offers in active or evidence-suspended pairs whose Tesco evidence is older than 10 days (proven: ordinary targeted expansion; unproven: evidence-only capture). Pairs suspended for identity or SKU changes are never targeted. The status function still decides. Collector pin `:24` → `:25`.

**Catalogue expansion (campaign `tesco-catalogue-20261115`, $50):** new departments acquired 6 Dec: Frozen 945 ($1.69), Bakery 678 ($1.21), Household 1,353 ($2.42), Baby & Toddler 763 ($1.37), Pets 590 ($1.06; dataset recovered from the charged run after a download failure). Health & Beauty failed before starting (no charge) and was retried. Probes $0.063. `drinks/all` returned Fresh Food items (wrong slug) and was skipped. 2,693 branded, GTIN-bearing SKUs not in the catalogue → governed barcode capture at Dunnes/SuperValu (`catalogue-capture-loop-20261206.sh`) → onboarding (`barcode-onboard-v1`).

## 3 December 2026 00:45Z — $50 cap live; first-price pipeline run; digest egress measured; lapsed holds categorised

**Applied (#466, main 1f13eb6):** both renewal schedules (03:40Z `smie-prod-tesco-renewal-daily`, 15:40Z `smie-prod-tesco-renewal-retry`) run `smie-prod-tesco-apify-collect:24` with `APIFY_BUDGET_USD=50`; usage alarms $25 / $40. SNS email subscription to the ops recipient is **PendingConfirmation**: no alarm email is delivered until the recipient confirms the AWS message. The first scheduled runs on `:24` (3 Dec 03:40Z and 15:40Z) were NOT yet observed at the time of writing.

**Spend:** Apify ACCOUNT cycle 8 Nov–7 Dec: $29.49 of the $80 limit (≈ $50.5 left in the cycle). Renewal ledger `tesco-renewal-2026-12`: $1.28 of $50. Growth ledger `tesco-apify-20261108` (owner-approved $50 cap, used since the first-price waves): $11.81 → $11.99 of $50 after tonight's evidence run ($0.18 for 97 evidence pages). Approval assessment uses Bedrock only (not measured).

**First-price pipeline (eligible pool is small):** selector counts at 23:45Z: 74 no-receipt both-peer candidates without evidence, 58 with evidence, 0 live approvals.
- Approve (existing evidence): 41 assessed, 0 approved (29 first-price peer hold, 10 deterministic, 2 AI uncertain).
- Evidence run (`:24`, 4 batches): 97 pages recorded, 0 price writes.
- Approve (new evidence): 132 assessed, **2 approved** (expire 6 Dec 00:35Z); held 93 deterministic, 29 peer, 2 AI rejected, 6 AI uncertain.
- One-off schedule **`smie-prod-tesco-first-price-20261204`** at `at(2026-12-04T01:00:00)` UTC (outside Terraform; ActionAfterCompletion DELETE): `:24`, expansion + `APIFY_ALLOW_FIRST_PRICE=1`, `APIFY_TARGET_IDS` = the 2 approved offers, 1 batch, growth cap $50.
- **Growth blocker:** the first-price route can add ~2 prices from the current pool. Reaching 1,500 (+281) needs more Tesco offers that pass the deterministic gate and have two fresh peers: canonical name/brand/pack enrichment of generic records, guarded mapping repair, and new Dunnes/SuperValu matches. Ordinary expansion of proven-never-observed mappings yields ~0.2% and is not re-run.

**Lapsed Tesco holds (13), kept separate:**
- Temporary, no regular price on Tesco's page (retried daily by the lapsed-recovery pass; 24h URL exclusion): 253780736 Mini Babybel 6x20g; 256876792 Free From Fusilli 500g; 296048583 Lindt Excellence 78% 100g; 305965589 Biotiful Kefir 1L; 309175544 Salt & Vinegar Rice Cakes 130g; 314943636 Properoni 80g; 321761443 Pringles Smokey Bacon 165g; 323324238 Bunalun Organic Black Beans 400g.
- Genuine identity (canonical record vs Tesco listing; need repair/enrichment, not retries): 256138952 Pedigree Biscrok 500g (canonical says Multi Mix); 256149795 Tesco Dried Oregano (canonical "Oregano Dried", no pack); 295871790 Blue Dragon Chow Mein sauce (canonical has no brand/pack); 302134799 Colgate Max Fresh Cooling Crystals (canonical "Max Fresh Blue"); 322992536 Gillette Shave Foam Sensitive (canonical generic "Shaving Foam 250ml").

**Egress after the digest:** 20:31Z–00:17Z: 33 full status downloads (≈ 53 MB) vs ≈ 305 (≈ 490 MB) at the earlier rate, an 89% cut; 0 downloads 21:26–23:16Z. Every later download followed a real status change (17 distinct digests; active rows 1,872–1,876 as pairs crossed the 14-day evidence window or gained evidence), and both web tasks picked each change up within 0–80 s of each other, on their next 60 s check. Ledger read: 0 rows. 0 `review ledger unavailable` errors.

## 2 December 2026 23:30Z — Tesco renewal hard cap raised to $50/month (owner-approved); alert email subscribed

- Owner approved **$50/month** (not the proposed $300) for campaign `tesco-renewal-YYYY-MM`: `var.tesco_renewal_monthly_cap_usd` default 20 → 50, passed as `APIFY_BUDGET_USD` to both renewal schedules (03:40 and 15:40Z). Hard enforcement unchanged (`apify_reserve_budget` refuses over-cap reservations). Usage alarms now $25 (50%) and $40 (80%); budget-exhausted, expiry-risk and missed-renewal alarms unchanged. The Apify ACCOUNT limit stays a separate outer ceiling.
- SNS `smie-prod-tesco-alerts` email subscription: `var.tesco_alert_email`, defaulting to the existing ops recipient `var.scrape_alert_email` (set in the gitignored `terraform.tfvars`; no address committed). AWS sends a confirmation email; alarms are delivered only after the recipient confirms it.
- Owner-verified production at 23:22Z: Tesco 1,219, Dunnes 1,624, SuperValu 2,229 fresh; 334 fully verified three-store products.

## 2 December 2026 (evening) — Recovery reconciled; digest live; renewal budget made explicit + alerted; second daily renewal

**Recovery outcome (collector `:22` renewal 10:42–12:20Z, then `:23` renewal + lapsed recovery 12:20–13:49Z):**
- Renewal: 341 renewed; of the 134 expiring within 24 h, 131 renewed (3 held, now 6 days old).
- Lapsed recovery: 322 selected (104 with fresh Dunnes AND SuperValu prices first), **309 accepted, 13 held**, then `no_eligible_products`.
- Holds (18 across both runs, none retried today): 12 `unavailable_or_no_regular_price` (Tesco page shows no regular price); 6 identity (`ai_uncertain`, `candidate does not establish full exact canonical identity`, `measureExactnessFailed`). Re-selection after 20:30Z: exactly those 13 lapsed remain. Identity holds need mapping repair, not retries.
- Fresh Tesco prices 910 → **1,219**; fully verified three-store products 276 → **334** (run-verified after-recovery, 13:45Z; owner confirmed both at 20:30Z).
- Missed jobs all rerun and exited 0 (13:16–13:30Z): machine-pair-approvals (0 new: 781 Dunnes–Tesco and 710 SuperValu–Tesco already active; remainder held by identity rules), price-watchdog, check-alerts, agent-tasks, scrape-watchdog. The 29 Nov machine run is confirmed (36 approvals).
- Unattended orchestration used: `~/smie-private/sv-tesco-pilot-20261117/recover-20261202.sh` (one-off).

**CORRECTION (budget):** December renewal spend is **$1.28 of $20** (`apify_campaign_committed_usd('tesco-renewal-2026-12')`), not $18.81. The `spentUsd` field of `batch_done` is the ledger's REMAINING amount (`src/lib/tesco-apify-collection.ts`, `spentUsd = remainingUsd`). Measured settled cost ≈ $0.002 per request (650 requests today). Need at current coverage (1,219, renewed every 4–5 days): ≈ 8,000 requests ≈ $16/month; at 1,500–2,000 prices ≈ $20–33/month, so the $20 cap would stop renewals mid-month as coverage grows.

**Where the $20 cap lives:** `scripts/tesco-apify-collect.ts` (`APIFY_BUDGET_USD`, default 20 for renewal) → passed as `p_cap` to `apify_reserve_budget`, which refuses (`budget_exhausted`) any reservation that would take committed spend (settled actual + outstanding reserved) over the cap for campaign `tesco-renewal-YYYY-MM`. Outer ceiling: the Apify ACCOUNT monthly usage limit (Apify console; $80 as of 15 Nov), across all campaigns.

**This PR (no spending change):**
- `infra/terraform/tesco-apify.tf`: `var.tesco_renewal_monthly_cap_usd` (default **20**, validation ≤ 300) passed explicitly as `APIFY_BUDGET_USD`. Raising to $300 = changing that default, **only after explicit owner approval** (prepared separately, not applied).
- Alerts: SNS topic `smie-prod-tesco-alerts` (optional email via `var.tesco_alert_email`; recipient must confirm). Alarms: renewal spend ≥ 50% / ≥ 80% of the cap (metric `TescoRenewalCommittedUsd` from a new collector `budget_status` event); any `budget_exhausted` stop; > 25 prices still expiring within 24 h after a renewal run (`TescoExpiring24hAfterRenewal`). The existing `tesco-renewal-missed` alarm now notifies the topic (no alarm had an action before).
- Second daily renewal `smie-prod-tesco-renewal-retry` at 15:40Z, identical input and caps. The 24 h per-URL exclusion means it only requests what the 03:40 run did not (failure, early stop); holds are not requested twice a day.
- Collector `budget_status` event; pin `:23` → `:24` (register `:24` from this PR's image before `tofu apply`).

**Egress after the digest (migration 20261203090000 applied by the owner via the ChatGPT Supabase route):** `current_pair_review_status_digest(true)` returns 200, 34 bytes, stable value `0dd3c576…`. Web tasks: about 87 full status downloads/hour (1.61 MB each, ≈ 140 MB/h) before 20:30Z; one per task at 20:30Z and none after (measurement window in the PR description).

## 2 December 2026 (later) — Supabase restored (Pro); recovery running; pair-review egress cut (migration 20261203090000 NOT applied)

**API restored.** The owner upgraded the organisation to Pro. First clean API response at 10:40:34Z (five consecutive 200s, `current_pair_review_status_json` 200, site `/api/products` back to 200 from 500).

**Baseline at restore (10:41Z):** Tesco 910, SuperValu 2,225, Dunnes 1,623 fresh prices (7-day); 0 Dunnes/SuperValu prices under 24 h old.

**Missed during the restriction (03:40–07:45Z):** Tesco renewal 03:40, Dunnes 05:10, SuperValu 05:20, machine-pair-approvals 06:30, price-watchdog + check-alerts 07:30, agent-tasks 07:35, scrape-watchdog 07:45.
- Dunnes and SuperValu catch-ups (`aws ecs run-task smie-prod-scheduled:21`, `CRON_JOB=<job>`): the first attempts at 10:42Z both failed on a statement timeout in `select_store_products_for_refresh` (cold database straight after the restore, both at once). The same RPC then took 3.7 s cold / 0.6 s warm. Rerun one at a time: `vercel_dunnes_20261202104639` (1,784 targets) and `vercel_supervalu_20261202104815` (2,478 targets).
- Tesco renewal catch-up on collector `:22` (schedule settings) started 10:42Z: 134 expiring within 24 h at start.

**Release of #463:** image `054881a-prod` built; collector `smie-prod-tesco-apify-collect:23` registered (differs from `:22` only in the image); `tofu apply` changed only `smie-prod-tesco-renewal-daily` (→ `:23`, 40 batches, `APIFY_RECOVER_LAPSED_DAYS=7`, `APIFY_RECOVER_MAX_BATCHES=20`). Web and worker images stay `7477f32-prod`.

**Egress, measured 2 Dec (per web task; 2 web tasks; ALB 24–36k requests/day so the 60 s caches refresh nearly every minute):**

| Read | Bytes | Interval | Per task per day |
|---|---:|---|---:|
| `current_pair_review_status_json(p_active_only=true)` (1,882 rows) | 1.61 MB | 60 s | ~2.3 GB |
| 14-day `retailer_offer_pair_reviews` ledger (1,920 rows; used only to find negative reviews, of which there are 0) | 1.57 MB | 60 s | ~2.3 GB |
| `latest_prices` (4,758 rows) | 2.86 MB | 10 min | ~0.4 GB |
| `products` (3,616 rows) | 0.98 MB | 30 min | ~0.05 GB |

About 10 GB/day (~300 GB/month) across both tasks, ~90% from the two pair-review reads.

**Fix (this PR):**
- `src/lib/comparison-reviews.ts`: beside durable approvals, the ledger read fetches only `not_comparable` reviews, then every recent review touching those offers (either orientation), so a newer review still supersedes a negative. Same result as before; 0 rows today instead of 1.57 MB/min. No migration needed.
- Migration `20261203090000_pair_status_digest.sql`: `current_pair_review_status_digest(p_active_only)` = MD5 of the same active rows, after the same side-cache refresh, in a fixed order. The app still checks every 60 s and downloads the 1.6 MB only when the digest changes, so revocations, SKU/identity changes and evidence expiry are picked up exactly as quickly as before. A digest read error fails closed (no approvals served). Until the migration is applied, every check downloads as before. `src/lib/pair-status-side-cache-sql.test.ts` proves the digest equals an MD5 of the exact (uncached) rows at every step and changes on a suspension.
- Each full status download logs `[comparison] pair status downloaded` so CloudWatch can count downloads after release.

## 2 December 2026 — Tesco freshness incident: renewal failures fixed; Supabase API restricted (egress quota)

**Owner baseline, 2 Dec 07:58Z:** 910 fresh Tesco prices (1,224 on 1 Dec), 276 fully verified three-store products (333 on 1 Dec). 314 Tesco offers expired in the previous 24 h and 134 more expire in the next 24 h.

**BLOCKER (owner action): Supabase API restricted.** Every PostgREST call returns HTTP 402 `exceed_egress_quota` ("The project owner must upgrade their plan or remove spend caps to restore service"). Still 402 at 08:05Z. Collection, renewal, matching and measurement cannot run until the owner raises the plan or removes the spend cap. Likely egress consumers (not yet measured, not yet changed): the website catalogue rebuild re-reading the pair-status JSON every 60 s per web task; the Tesco selector re-reading all mappings, pair reviews (with `machine_evidence`) and pair status on every batch; and operator measurement scripts.

**Why 314 offers lapsed.** The 24 Nov first-price cohort (750 prices) became due for renewal on the same day, and four separate failures followed:

| Run | Failure |
|---|---|
| 29 Nov | Capped at 500: schedule `APIFY_MAX_BATCHES=20` × batch 25. |
| 30 Nov | Task crashed after 3 batches on `apify_finalise_tesco_page: lease_lost_or_superseded`. |
| 1 Dec | Task crashed on one offer's `observation_changed` refusal; one item's error ended the whole run. |
| 2 Dec | `exceed_egress_quota` (above). |

The database allows renewal only while `latest_prices` (7-day window) still holds the observation, so once lapsed an offer can only be collected in expansion mode. Before this PR, expansion re-ran the full AI identity check for it.

**Fix (this PR; deployment waits on the Supabase restriction):**
- `src/lib/tesco-apify-collection.ts`: a per-item finalise refusal (`observation_changed`, `mapping_snapshot_changed`, `no_recorded_ok_page_for_mapping`, `not_due_or_observation_changed`, `already_observed`) now holds that item only (`finalise_recheck_failed`). A lost lease ends the batch with `stopped='lease_lost'`, and the script starts the next batch with a fresh lease. Unknown errors still abort (fail closed).
- New `lapsedRecovery` deps flag: a PROVEN offer collected in expansion may reuse its unchanged identity verification under the same rule as renewal (deterministic gate passed, same fingerprint, current rule version, unexpired, not invalidated). It never applies to an unproven first-price candidate.
- New `src/lib/tesco-lapsed-recovery.ts` and `APIFY_RECOVER_LAPSED_DAYS` / `APIFY_RECOVER_MAX_BATCHES` in `scripts/tesco-apify-collect.ts`: after its renewal batches, a renewal run also recovers proven offers with a success receipt within (7 + N) days and no current price, products with fresh Dunnes AND SuperValu prices first. Spend comes from the monthly renewal campaign (`tesco-renewal-YYYY-MM`, $20). Legacy long-lapsed holds fall outside the window and are not blanket-retried.
- `infra/terraform/tesco-apify.tf`: daily renewal `APIFY_MAX_BATCHES` 20 → 40 (up to 1,000 renewals), `APIFY_RECOVER_LAPSED_DAYS=7`, `APIFY_RECOVER_MAX_BATCHES=20`; collector pin `:22` → `:23`. Register `:23` from this PR's image before `tofu apply`.

**Recorded late (28 Nov – 1 Dec, before the incident):**
- Machine matching added 197 approvals on 28 Nov; 76 of the 86-product cohort became fully verified (246 → 322).
- The 469-entry barcode recapture was fully processed: 55 strong observations; 18 new offers attached (SuperValu strong 9 + review 3, all 12 priced; Dunnes strong 4 + review 2).
- Brennans pack corrections applied (#461); Dr. Oetker Bistro Speciale held (#462, product format differs between retailers). Release `7477f32` on web, SQS consumer and scheduled tasks.
- Unconfirmed: the 29 Nov machine-matching run (ECS task `5b22c1d0095c431ebfafe25fccfa699a`).

**Next once the API is restored:** run renewal for the expiring offers; run lapsed recovery for the 314 (the 56 that restore three-store comparisons first, then the 103, then the rest); then machine matching, and remeasure against the 910 / 276 baseline.

## 28 November 2026 — SuperValu review-tier tranche complete (migration 20261128090000 applied as 20261126082028)

- `scripts/supervalu-review-attach.ts`, 5 batches over 270 candidates: **120 attached** (35, 22, 31, 18, 14), each with an active AI acceptance (basis `ai_review`).
- Held 150, all identity holds; none were retried:

| Reason | Count |
|---|---:|
| Structural (brand, pack or variant conflict, or non-wording review note) | 77 |
| Retailer-only material word | 20 |
| Material word missing | 16 |
| AI uncertain | 11 |
| Barcode no longer a review-tier resolution of the SKU | 15 |
| AI rejected | 5 |
| AI unavailable | 3 |
| Numeric word missing | 3 |

- Targeted price collection (`sv-ids-call.mts`, run `vercel_supervalu_20261128112030`): **120 of 120 priced, 0 failed**. 86 of those records already had fresh Tesco and Dunnes prices.
- **Production defect fixed in this PR:** `scripts/machine-pair-approvals.ts` paged the uncached `current_pair_review_status`, which now exceeds the statement timeout (57014). The daily `machine-pair-approvals` run failed on 26 and 28 Nov (it succeeded on the 27th). It now reads `current_pair_review_status_json` once.

## 25 November 2026 23:30Z — Review-tier matching live; SuperValu review attach awaiting migration 20261128090000; catalogue SWR; name corrections

**Release a9baaf0** (#456, #457, #458):
- Web, sqs-consumer and scheduled tasks run a9baaf0.
- Collector rev 22 (6979b32) is the daily renewal pin (applied with tofu).
- One-off review task family `smie-prod-oneoff-review:3` (7aceea8, task role `smie-prod-task` for Bedrock).

**Dunnes review-tier:**
- 79 of 81 AI acceptances active via `scripts/barcode-review-accept.ts` (#456: SKU-bound captures only; a later search-LISTING capture was correctly refused).
- Machine matching: +121 approvals (Dunnes–Tesco 68 passed, 1 refused = 67; Dunnes–SuperValu 54; SuperValu–Tesco 16 passed, all refused on brand). 1,678 active.
- Fully verified three-store: 206 → 248.

**SuperValu review-tier (#457):**
- Migration `20261128090000_supervalu_review_attach.sql` NOT applied (handoff `README-20261128-handoff.md`). Runner `scripts/supervalu-review-attach.ts` via `run-svrev.sh` (private).
- Dry run on the first 60 of 270: 35 would attach. Held: 11 structural, 5 material word missing, 4 retailer-only material word, 1 numeric, 3 AI, 1 barcode not found.

**Overnight 24→25 Nov (verified):**
- w6 accepted 35 of 38 (3 held). c5 and c6 found 0 eligible. Machine pairs at 21:16 and 00:16 added 0.
- All one-off firstprice and machine-pair schedules deleted after verification.

**Performance (normal traffic):**
- `current_pair_review_status_json` takes about 0.5 s (cache).
- Product pages took about 50 ms, but one request per minute waited 5.7–10.8 s for the 60-second catalogue rebuild. #458 serves the previous build during ONE background rebuild, with a max-stale bound of 10 min. After the release, 1 slow request in 16 samples, possibly a new task's first build; re-check.

**Names (#458):**
- `scripts/catalogue-name-quality.ts` over 3,616 products: 4 brand typos, 1 duplicate pair, 549 upper-case units, 258 brand not stated, 11 all-caps, 2 whitespace.
- Applied the 4 corrections in `CANONICAL_NAME_CORRECTIONS` (Batchelore→Batchelors, Clonakility→Clonakilty, Odlum→Odlums, Dr. Oekter→Dr. Oetker). Old URLs permanently redirect once the 30-min product-record cache expires.
- Retailer source names are unchanged.
- The possible duplicate "Batchelor Curried Beans 400G" / "Batchelors Curried Beans 400g" is reported, not merged.

**Three-store gaps:**
- 1,274 two-store products. The third offer exists for Tesco 494, Dunnes 15, SuperValu 4; 761 have no third offer.
- Tesco evidence tranches gt-tr-aa..ac (494) are running (rev 22, lease wait). They need approval and first-price expansion 24h after each tranche.
- SuperValu and Dunnes `missing=1` runs were started at 23:20Z.

## 24 November 2026 22:50Z — Tesco first-price waves complete; review-tier and pair-status PRs merged (migrations 20261126090000 + 20261127090000 NOT applied)

**Production at 22:25Z:**

| Metric | 07:41Z | 22:25Z |
|---|---:|---:|
| Tesco fresh | 446 | **1,196** |
| SuperValu fresh | 2,100 | 2,100 |
| Dunnes fresh | 1,566 | 1,647 |
| Total fresh | 4,112 | **4,943** |
| Products at 2+ retailers | 1,137 | 1,696 |
| Products at all three | 242 | **435** |
| Verified priced pairs | — | 1,296 (892 products) |
| Fully verified three-store | 55 | **202** |
| Active approvals | 1,557 | 1,558 |

**First-price waves** (`verify-firstprice.mjs`): 750 Tesco first prices from 785 requests, 35 held on identity, 0 unattempted.

| Wave | Accepted | Held |
|---|---:|---:|
| w1 | 168 | 17 (1 unavailable) |
| w2 | 180 | 5 |
| w3 | 172 | 13 |
| w4 | 185 | 0 |
| w5 | 45 | 0 |

- The lease wait worked: w2 and w3 waited behind w1 and w2 instead of failing.
- Catch-ups c1–c4 found nothing eligible, which is correct.
- Schedules w1–w5 and c1–c4 were deleted after verification.
- Still pending: c5 (22:25), w6 (22:50; 43 offers, 38 approved), c6 (25 Nov 00:30), and machine pairs at 25 Nov 00:15. Rollout freeze until 25 Nov 00:20Z.

**Review-tier Dunnes:** 81 attached and priced (`barcode-review-ai-v1`, #451/#452). Their machine pairing needs migration 20261126090000.

**#453 (migration `20261126090000_barcode_review_acceptances.sql`, handoff `README-20261126-handoff.md`):**
- Adds an append-only AI-acceptance store, a basis-aware `current_machine_associations` view, and policy `barcode-review-ai-v1`.
- `barcode-exact-v1` is unchanged: it uses basis strong only.
- Runner: `scripts/barcode-review-accept.ts`. After apply: record the 81 acceptances, then run machine pairs.
- SuperValu review tier (270 candidates) is still not built; it needs a review-aware SuperValu attach.

**#454 (migration `20261127090000_pair_status_side_cache.sql`, handoff `README-20261127-handoff.md`):**
- From the production plan: 3,118 side evaluations at about 2 ms each, re-derived on every read.
- The fix is an incrementally maintained per-side evidence cache, folded from a global `recorded_at` watermark, with an equivalence test and mutation checks.
- PGlite: repeat read 24 ms vs 634 ms exact. NOT a production figure: the owner benchmarks the SECOND call after apply.

## 23 November 2026 22:50Z — Tesco first-price waves for 24 Nov (release 6ecf530, #447/#448)

**Production at 22:45Z:**

| Metric | Value |
|---|---:|
| Tesco fresh | 449 |
| Dunnes fresh | 1,568 |
| SuperValu fresh | 2,100 |
| Total fresh | **4,117** |
| Products at 2+ retailers | 1,143 |
| Products at all three | 242 |
| Active approvals | 1,512 |
| Fully verified three-store | 55 (measured 21:34Z) |

Apify account $24.23 of $80; growth ledger about $39.9 of $50 left.

**Release 6ecf530:**
- Web, sqs-consumer and scheduled tasks run 6ecf530 (scheduled task def revision 17).
- Collector `smie-prod-tesco-apify-collect:21` adds `APIFY_LEASE_WAIT_MINUTES`.
- The pair-status single read falls back to paging until migration `20261125090000` is applied by the owner (handoff `README-20261125-handoff.md`).

**First-price plan** (`~/smie-private/.../firstprice-plan.mjs`, read-only):
- Onboarded offers: 785 have a live, snapshot-valid approval (150 of them priority, i.e. priced at both SuperValu and Dunnes). 90 have no approval (held on identity).
- Earliest approval expiry is 26 Nov 18:17Z.
- Waves are built from each offer's OWN last page time + 24h + 5 min, with priority offers first in each wave file. Never sort the id files.

**One-off schedules** (`ActionAfterCompletion NONE`, so they stay until completion is verified with `verify-firstprice.mjs`, then are deleted by hand). All use rev 21 with `APIFY_LEASE_WAIT_MINUTES=240`, so a wave that finds the lease busy waits instead of failing. Scheduler retries are 3.

| Schedule | Time (UTC) | Offers |
|---|---|---|
| `smie-prod-tesco-firstprice-w1-20261124` | 24 Nov 16:40 | 185 |
| `smie-prod-tesco-firstprice-w2-20261124` | 24 Nov 17:32 | 185 |
| `smie-prod-tesco-firstprice-w3-20261124` | 24 Nov 18:26 | 185 |
| `smie-prod-tesco-firstprice-w4-20261124` | 24 Nov 19:23 | 185 |
| `smie-prod-tesco-firstprice-w5-20261124` | 24 Nov 19:36 | 45 |
| `smie-prod-tesco-firstprice-w6-20261124` | 24 Nov 22:50 | 43 new onboarded, 38 approved |
| `smie-prod-tesco-firstprice-c1..c5-20261124` | 24 Nov 22:05–22:25 | catch-ups for waves 1–5 |
| `smie-prod-tesco-firstprice-c6-20261125` | 25 Nov 00:30 | catch-up for wave 6 |
| `smie-prod-machine-pairs-20261124T21`, `smie-prod-machine-pairs-20261125T00` | 24 Nov 21:15, 25 Nov 00:15 | machine pair approvals |

- A catch-up re-selects only offers still eligible: approved, unpriced, and not requested in the last 24h. A missed wave is therefore recovered, and an attempted URL is never re-requested within 24h.
- The machine-pair schedules use `smie-prod-scheduled:17`. Do NOT run a terraform/tofu rollout before 25 Nov 00:20Z: it deregisters :17.

**Other changes:**
- **Categories (#448):** 43 more products onboarded (42 new records, 1 attach); 918 onboarded in total.
  - SuperValu attach +21, queued for price through `sv-ids-call.mts`, which without `FAILURE_RUN` uses missing-only selection.
  - Dunnes attach for 30 of them is running.
  - Evidence recorded for all 43; 38 approved.
- **Detached legacy offers (179 with a GTIN):** retailer barcode search capture.
  - Strong: Dunnes 12 (10 unowned → 7 attached and priced, 3 held; 2 owned by another record, held because re-homing is not built). SuperValu 3 (1 unowned, 2 already on the record).
  - Review tier: Dunnes 88, SuperValu 94. Wording differences only (e.g. "Sun-Ripened" vs "Sundried", extra descriptive words). Barcode policy needs review or an AI-reviewed route before these associate. Not built.

## 23 November 2026 22:05Z — First-price reliability + pair-status single read (migration 20261125090000 NOT applied)

- **Collector lease wait:** `APIFY_LEASE_WAIT_MINUTES` (default 0, max 360) in `scripts/tesco-apify-collect.ts` via `src/lib/tesco-apify-lease-wait.ts`.
  - Only the begin-run refusal `apify_begin_tesco_run: apify_gate_unavailable` is retried. It is the first write of a batch, so no reservation, request or page precedes it.
  - Timed first-price runs now wait for the single lease instead of losing their tranche.
- **Pair status:** `src/lib/pair-status-read.ts` reads `current_pair_review_status_json` in ONE execution. It falls back to the paged read until the migration is applied. Both the app (`comparison-reviews.ts`) and the collector selector use it.
  - Migration `20261125090000_pair_status_single_read.sql` also narrows the latest-review sort to key columns. Output is identical (equivalence test).
  - Handoff: `supabase/operator/README-20261125-handoff.md`.

## 23 November 2026 21:35Z — Onboarded catalogue converted to prices (release 39ab6d3, #444/#445)

**Production, measured 21:34Z** (fresh within 7 days):

| Metric | 11:21Z | 16:26Z | 21:34Z |
|---|---:|---:|---:|
| Tesco fresh | 416 | 416 | **449** |
| Dunnes fresh | 1,001 | 1,013 | **1,538** |
| SuperValu fresh | 1,643 | 2,029 | **2,079** |
| Total fresh | 3,060 | 3,458 | **4,066** |
| Products at 2+ retailers | 968 | — | **1,135** |
| Products at all three | 242 | 242 | 242 |
| Active machine approvals | 427 | 427 | **1,512** |
| Verified priced pairs (app policy) | — | — | 481 (371 products) |
| Fully verified three-store | 55 | 55 | 55 |

- **875 onboarded records:** 805 now have a fresh price at one retailer or more (SuperValu 433, Dunnes 537). 165 are priced at BOTH SuperValu and Dunnes and need only their Tesco first price to become three-store.
- **Release 39ab6d3 (#444):**
  - Web, sqs-consumer and scheduled tasks run 39ab6d3.
  - Tesco collector revision `smie-prod-tesco-apify-collect:20`; daily renewal pinned to it in #445 (applied).
  - Fixes: GTIN zero-padding in `independentExactIdentity`, and multipack notation in the SKU-bound SuperValu and Dunnes checks.
- **SuperValu:** 438 attached, 386 priced in the `missing=1` refresh. 51 of the 52 failures were re-queued on the new image; 50 priced. The one still held is "125g" vs "125 ml".
  - The run's other 244 failures are legacy generic records or delisted pages: 123 `no_confident_remap`, 120 `empty_product_state`. They are correctly held.
  - Private helper `sv-ids-call.mts` queues exactly the listed offers through the existing queue path.
- **Dunnes:** 537 attaches priced out of 645 strong hits (`dunnes_barcode_renewal_*` runs, 15 runs). 22 notation holds were retried on the new image; 13 confirmed.
  - `scripts/dunnes-barcode-renewal.ts` processes at most 50 targets per run.
  - The `failed` legacy `missing=1` run (129 offers) was identity holds only, no network failures.
- **Tesco evidence:** 1,056 offers, 6 tranches. 875 of the onboarded offers recorded evidence. The detached offers were not eligible for evidence: they already had retained evidence, or a success receipt.
- **Tesco approvals:** 174, 176, 169 and 116 (tranches 1, 2, 3 and 5), plus 31 detached. About 89% approve; holds are pack, peer-brand and deterministic.
- **Tesco detached first prices:** a run made now gave 33 Tesco prices from 110 requests.
  - 60 are held as "deterministic gate did not confirm". These are proven detached records with no peer. Self-evidence applies only to unproven offers, so that boundary is kept. They need SuperValu or Dunnes peers attached to their new records, which is not built yet; that is the next step.
- **24-hour rule:** applies per URL. One-off EventBridge `at()` schedules run the first-price expansion for each tranche 24 hours after its own evidence. They are outside Terraform and delete themselves after running.
  - Tranches 1–5: `smie-prod-tesco-firstprice-t1..t5-20261124` at 16:35, 17:35, 18:35, 19:35 and 20:35Z on 24 Nov.
  - Machine pair approvals: `smie-prod-machine-pairs-after-firstprice-20261124` at 21:45Z.
- **Spend:** Apify account usage went from $22.33 to $24.15 ($1.82 this round). The growth ledger had about $39.96 of its $50 cap remaining. Bedrock inference was not measured.
- **Performance:** `current_pair_review_status` takes about 4 s per 1,000-row page with 1,512 active approvals (about 1 s at 427). The app caches it for 60 s. Not yet a failure; an index or SQL optimisation is a follow-up.
  - Note: a PostgREST `Range` header is ignored on POST RPC calls; page with `?offset=&limit=`.

## 23 November 2026 17:40Z — Onboarded catalogue: production run and three identity-notation fixes

Production results (both migrations applied, `20261123124508` and `20261123152530`):

- **Onboarding:** 875 new catalogue products (`catalogue_repairs` kind `onboard_tesco`). Held: 70 no category, 55 target already has a Tesco offer, 7 contradictions, 2 mixed. 1 was refused by the database.
- **SuperValu:** 438 offers attached by barcode repair. The targeted `missing=1` refresh priced 386.
  - 52 failed with `no_confident_remap`. Cause: the direct-page pack check read "4 x 90g" (Tesco) and "4 Pack (90 g)" or "4 Snap Pots (800 g)" (SuperValu) as different packs.
- **Dunnes:** attach on the 645 records with a strong Dunnes barcode hit is running in tranches. The renewal script processes at most 50 targets per run.
  - First 71 attempted: 54 confirmed and priced.
  - Held: `title_words_missing` for "3X80g" vs "3 x 80g", "Jar" and "23.7g"; `multipack_differs` for "6x24g" vs "6 Pack" with a 144g structured size; genuine pack differences.
  - The `failed` Dunnes `missing=1` run (129 legacy offers) was all identity holds: 88 `no_confident_match` on generic canonical records, 41 `no_search_results`. None were network failures.
- **Legacy mismatches:** 181 Tesco offers detached. 10 refused because a positive pair decision involves the offer; they are left for review.
- **Tesco evidence:** 1,056 offers (875 onboarded + 181 detached), 6 tranches of 190, one lease at a time. Tranche 1: 190 of 190 usable.
  - Approvals: 0 of 190 (174 `ai_uncertain`).
  - Cause: `independentExactIdentity` compared the recorded mapping GTIN to Tesco's GTIN as strings. Onboarding records "5000237130612"; Tesco states "05000237130612". The model said `verified_exact`, but the deterministic gate failed.
  - Local dry run with the fix: 7 of 8 approve on the self-evidence route.
- **24-hour restriction:** applies per URL, from that URL's own evidence request. Approval needs no request and runs as soon as each tranche lands; approvals last 72 hours. First-price expansion can start 24 hours after each tranche's evidence.

The fix PR (all equality-preserving, tested):

1. **Tesco:** compare the mapping GTIN with `sameBarcode`, so leading zeros don't matter and any other difference still fails.
2. **SuperValu:** on the mapping's own SKU-bound page only, accept the same count and total in a different multipack notation. A bare total matches only count × per-unit, so "41g" is never "6 Pack (41 g)". Replay: 51 of 52 recover; the one held is g vs ml. 0 of 67 older generic failures change.
3. **Dunnes:** measures are removed before the title-word check, and "jar" is packaging wording. "N Pack" (plus any whole-pack total) equals the reference multipack only when the count matches and Dunnes' structured size equals count × per-unit exactly.

## 23 November 2026 — Onboarding apply failed safely; legacy Tesco mismatch detach (migrations 20261124120000 + 20261124130000 NOT applied)

- **Onboarding first `APPLY=1`** (after 20261124090000 was applied as history `20261123103204`): all 730
  creations refused with 23502 (`products.category` NOT NULL). Nothing written. Fix is #442 (migration
  `20261124120000`, category from a deterministic Tesco department/aisle map; unmapped is held, never
  guessed). Dry run after the fix: 730 to create, 699 with a category; held 49 target already has a
  Tesco offer, 31 no category, 7 contradictions, 2 mixed. Category rule order fixed (Pet Care, Frozen
  ice cream, Snacks crackers/rice cakes before Pasta & Rice).
- **Legacy mismatches (345 genuine_mismatch), separate path:** migration `20261124130000_tesco_mismatch_detach.sql`
  adds `detach_tesco_offer`; policy `tesco-detach-v1` (`src/lib/tesco-mismatch-detach.ts`), runner
  `scripts/tesco-mismatch-detach.ts`. A detach needs a MATERIAL contradiction (measure, pack, brand,
  variant, formulation, product type), a branded offer and a retained-page GTIN. Own-label is held.
  The detached offer's price still goes through first-price evidence, AI and approval. Dry run: 191
  planned; held 88 own-label, 34 no category, 32 no retained identity.
- **Handoff:** `supabase/operator/README-20261124c-handoff.md` (apply 20261124120000, then 20261124130000).
- **Capture loop:** 3,450+ of 4,558 catalogue GTINs captured.

## 23 November 2026 10:30Z — Catalogue expansion: barcode-led Tesco onboarding (migration 20261124090000 NOT applied)

**New inventory.** The retained Tesco catalogue sample (15 Nov, `~/smie-private/tesco-catalogue`) has 7,084 unique
SKUs:

| Group | SKUs |
|---|---|
| **Branded, GTIN-bearing grocery SKUs NOT in our catalogue** | **4,558** |
| Already mapped | 908 |
| Own-label / unbranded | 1,546 |
| Excluded categories | 68 |
| Bad or restricted GTIN | 4 |

- **Capture.** A READ-ONLY governed barcode capture of all 4,558 GTINs at Dunnes and SuperValu is
  running (`catalogue-capture-loop.sh`, resumable; logs in `catcap/`).
- **Dry-run yield on the first 1,350:**
  - **395 new cross-retailer records** planned (Tesco + Dunnes and/or SuperValu, strong tier).
    Samples: Splenda Granulated 125g and McVitie's Digestive 315g at both retailers.
  - Held: 28 targets that already have a different Tesco offer, 5 with a contradicting offer.
  - Extrapolated: about 1,300 new products.

**PR #440** (merged, released as `fcdfbc6-prod`):
- **Migration `20261124090000_barcode_tesco_onboarding.sql`:** `onboard_barcode_tesco_offer`
  (SECURITY DEFINER, service_role only). It creates the Tesco offer on the one record owning the
  resolved SKUs, or on a new record named from Tesco's title. Strong, recent, hash-checked
  observations are bound in the same transaction. It refuses shared SKUs, SKUs owned by another
  record, a target that already has a Tesco offer, and own-label. No price is written.
- **Policy** `barcode-onboard-v1` (`src/lib/barcode-tesco-onboarding.ts`) and runner
  `scripts/barcode-tesco-onboarding.ts`.
- **Expansion-first refresh:** `missing=1` on the SuperValu/Dunnes trigger routes selects only
  offers with no trusted current price, in the SQL priority order. The daily `scheduled_full` is
  unchanged (tested). First runs selected SuperValu 244 and Dunnes 129, against 500/700
  mostly-fresh before. They are mostly delisted (early attempts all failed).
- **Review.** The semantic reviewer failed twice (tool stall/abort). The key risks were checked
  directly; see the PR. Full suite 1,594 passed.
- **Handoff:** `supabase/operator/README-20261124-handoff.md`.

**Tesco backlog** (retained review, read-only, 1,319 of 1,363 classified):

| Class | Proven | No receipt |
|---|---|---|
| needs_evidence | 566 | 310 |
| genuine_mismatch | 166 | 179 |
| catalogue_gap | 50 | 6 |
| exact_match | 41 | 1 |

The mismatches are Tesco SKUs mapped to a different product. Their fix is to re-home the Tesco
offer, not to retry.

**Pipeline after migration apply:**
1. onboarding `APPLY=1`
2. `barcode-catalogue-repairs` (its SuperValu attach stage covers the new records)
3. Tesco `APIFY_MODE=evidence` (self-evidence) for onboarded SKUs
4. Dunnes attach (`dunnes-barcode-renewal` attach mode, Tesco reference from that evidence)
5. SuperValu `missing=1` refresh
6. Tesco approve and expansion (first price)
7. machine approvals

Tesco expansion ceiling: $50 (owner, 23 Nov).

## 23 November 2026 00:35Z — Large collection campaign, tranche 1: eligible inventory exhausted under current safeguards

**Collection** (all existing routes, governors and identity checks):

| Retailer | Route | Requests | New prices | Refreshed | Failed |
|---|---|---|---|---|---|
| SuperValu | trigger route in-process, `limit=500&scope=targeted_validation` (priority selector) | 500 targets, 795 fetches | 36 | 216 | 248 |
| Dunnes | trigger route in-process, `limit=700&scope=targeted_validation` | 700 targets, 1,082 fetches | 0 | 553 | 147 |
| Tesco | expansion with first price + self-evidence, untargeted (peer-ranked) | 175 | 2 | — | 173 held |

- **SuperValu:** run `340077f9`. The 36 new prices include 35 of the 36 barcode-attached offers.
  Failures: 124 `no_confident_remap`, 123 `empty_product_state` (delisted), all non-retryable.
- **Dunnes:** run `c6b50fb8`. Failures: 96 `no_confident_match`, 51 `no_search_results`.
- **Tesco:** expansion was stopped deliberately after 7 batches at 2/175 accepted. Holds:
  measure/description gaps 69, AI uncertain/rejected 26, unavailable 15, brand/formulation/
  variant/pack conflicts 27. Spend was $0.28; the `tesco-apify-20261108` campaign has $1.77 of
  its $10 cap left.
- **Exhausted cohorts (0 targets):**
  - Dunnes SV-led discovery (`FOCUS=need_dunnes`, offsets 0/1000/2000)
  - SKU-bound stale renewal (`FOCUS=stale_dunnes`): all tried within 7 days
  - Tesco renewal: none due
  - Tesco pair targets: inside the 24 h window until about 16:45Z
- **Machine approvals:** 0 new (427 active). With the new SuperValu prices, app-verified priced
  pairs went 295 → **318** and fully verified three-retailer products 47 → **55**.

**Production** (22:22Z 22 Nov → 00:34Z 23 Nov):

| Measure | Before | After |
|---|---|---|
| Tesco fresh 7d | 400 | 416 |
| Dunnes fresh 7d | 972 | 1,000 |
| SuperValu fresh 7d | 1,604 | 1,640 |
| 2+ retailers | 961 (22:22Z) | 967 |
| Three-retailer priced | 226 | 241 |
| Fully verified three-retailer products | 43 | 55 |

**Remaining backlog** (usable mappings without a 7-day price): Tesco 1,360, Dunnes 118,
SuperValu 231. Almost all are identity-held or delisted. Growing Tesco further needs catalogue
repair of generic and mixed records (beyond the barcode-resolvable set), not more requests.

## 22 November 2026 23:10Z — Performance fixed; first automated catalogue repairs; released 05dafb3

**Migrations applied by the owner** (do not reapply; history version ≠ filename):

| Migration | Supabase history version |
|---|---|
| `20261123090000_barcode_catalogue_repairs.sql` | `20261122181219` |
| `20261123120000_pair_status_performance.sql` | `20261122220410` |

**Performance:**
- `current_pair_review_status` went from 5.2–5.8 s to about 1.0–1.1 s. The owner measured buffer
  hits falling from 1.47 M to about 24 k.
- PR #436 (`05dafb3-prod`):
  - one catalogue build is shared across requests (60 s TTL, in-flight dedupe, failures not
    cached)
  - `next start --keepAliveTimeout 65000`, above the ALB's 60 s idle timeout, for the
    low-rate ELB 502s
- Cold renders had queued on the single vCPU, reaching 99% CPU. After the deploy, on fresh
  tasks: the first request (the catalogue build) 4.1 s, then 11 never-opened product pages at
  about 0.1 s each, all 200.
- Released `05dafb3-prod` (web `smie-prod`, sqs-consumer, scheduled task). Rollback:
  `113ab04-prod`; tfvars backup in `~/smie-private`. The Tesco collector stays on rev 19
  (`3a4e82d-prod`); its code is unchanged.

**Repairs** (`scripts/barcode-catalogue-repairs.ts`, `APPLY=1`, policy `barcode-repair-v1`):
- **56 mixed records split** and **36 SuperValu offers attached**. Each attach has its
  `captured_product` evidence (36/36), and every moved offer is on its new record.
- Held: 24 where a remaining offer is not contradicted, 4 shared SKUs, 3 records whose name
  describes the Tesco side, 2 members not strong.
- All 350 prior approvals stayed `active`.

**After the repairs:**
- Dunnes attach (guarded, `ALLOW_ATTACH`): 74 targets, **28 attached** with SKU-bound prices.
  Held: 33 `canonical_supervalu_conflicts`, 11 by `confirmDunnesSku`, 2 excluded category.
- Machine approvals (`APPLY=1 CAPTURE=1`): **+77** (Tesco–SuperValu 38, Tesco–Dunnes 30,
  Dunnes–SuperValu 9); 7 refused by the DB; **427 active**.
- Tesco expansion (first price + self-evidence) over 119 Tesco offers in active pairs or on
  repaired records without a fresh price: 34 requested, **14 accepted** (5 via the pair-supported
  gap route), 20 held. Renewal selected 0 because of the 24 h exclusion.
- The 36 new SuperValu offers are priced by the 05:20 UTC SuperValu refresh. They were
  deliberately not re-scraped off-schedule.

**Production** (22 Nov 22:22Z → 23:08Z):

| Measure | 22:22Z | 23:08Z |
|---|---|---|
| Tesco fresh 7d | 400 | 414 |
| Dunnes fresh 7d | 972 | 1,000 |
| Three-retailer priced | 226 | 231 |
| Active approvals | 350 | 427 |
| App-verified priced pairs | 275 | 295 |
| Fully verified three-retailer products | 43 | 47 |

## 22 November 2026 (night) — Product-detail performance hotfix (migration 20261123120000 NOT applied)

**Finding** (owner measurement, confirmed by the agent over REST). `current_pair_review_status(now(), true)`
takes 5.2–5.8 s for 350 active reviews; the owner measured ~1.47 M shared-buffer hits.
- The app paged until an EMPTY page, so every cache miss ran the function twice (~11 s).
- Concurrent cache misses each ran their own read.
- Product pages (ISR, `revalidate` 1800) measured 1.3 s / **12.3–14.7 s** on misses and 0.04 s
  when cached.

**Causes in SQL:**
- `retailer_identity_responses` has no `store_product_id` index, so every side scanned the table.
- One global `observed` set was filtered by correlated subqueries per side (three times each).

**Fix:**
- Migration `20261123120000_pair_status_performance.sql`:
  - indexes `retailer_identity_responses(store_product_id, retrieved_at desc)` and
    `store_products(store, store_sku)`
  - the same status rules evaluated in one per-side LATERAL aggregate over index-backed evidence
  - return type and grants unchanged
  - `src/lib/pair-status-performance-sql.test.ts` proves the output is byte-identical to the
    previous definition across 24 records × 5 evaluation times × both filters (every status covered)
  - the durable and machine suites also run on it
- `src/lib/comparison-reviews.ts`:
  - paging stops at the first short page; the page size (1000) equals the measured PostgREST
    `max_rows` (1000)
  - concurrent cache misses share one in-flight read
  - the 60 s TTL, fail-closed behaviour and validation are unchanged

## 22 November 2026 (evening) — Automated barcode catalogue repairs (migration 20261123090000 NOT applied)

PR #434 (two reviews: NEEDS_CHANGES, then APPROVED) adds policy `barcode-repair-v1`:
- **Regroup (split a mixed record).** The Tesco origin offer and the offers its GTIN resolved on the
  same record move to a NEW record. Name and brand come from the barcode evidence.
  - Conditions: at least one remaining SKU-bearing offer whose own retailer resolved a different
    SKU; every remaining offer of any retailer (including Aldi) contradicts the Tesco product; no
    second listing at a member's retailer; no positive pair decision across the groups; and the
    record's name does not describe the Tesco side.
  - History is kept: `catalogue_repairs` holds the before-state and is append-only. Nothing is
    deleted, and prices and evidence stay with their offers.
- **SuperValu attach.** The SuperValu SKU that SuperValu's own search resolved is attached to a
  record that has no SuperValu row. It is bound in the same transaction to a direct SKU-bound
  page capture whose identity agrees strongly with the Tesco product.
  - The daily SuperValu refresh then prices it; machine approval matches it.
- **Runner:** `scripts/barcode-catalogue-repairs.ts`. Handoff:
  `supabase/operator/README-20261123-handoff.md`.
- **Dry run on production** (22 Nov): 428 origin groups.
  - **56 regroups planned.** The 21 sampled splits were all genuine mixes: Elvive vs
    Pantene/Herbal Essences, Chef Salad Cream 440g vs 315g, TK Red Lemonade vs 7Up Pink, Schwartz
    Mild vs Hot/Medium.
  - Held: 24 remaining offers not contradicted, 3 records whose name describes the Tesco side,
    4 shared SKUs, 2 members not strong.
  - 4 SuperValu attach candidates.

## 22 November 2026 16:55Z — RELEASED 3a4e82d (#431 clock fix + #432 pair support); collector rev 19

- **Image and rollout.** Image `3a4e82d-prod` was built by run 45042834241 (`ops/image-3a4e82d`,
  aws-prod approved) and rolled out with tofu:
  - web `smie-prod:21`, sqs-consumer `:11`, scheduled task definition
  - Tesco collector `smie-prod-tesco-apify-collect:19` (rev 18 + the new image); the daily
    renewal is pinned to `:19` (this PR)
  - www 200
  - Rollback: `826376e-prod`; tfvars backup `~/smie-private/tfvars.before-3a4e82d.bak`
- **Machine approvals run 4** (`APPLY=1 CAPTURE=1`): **+12 Tesco–Dunnes** (the batch-2 attaches
  already carried `captured_product_api` evidence from their finalisation); 2 refused by the DB.
  **350 active.**
- **Tesco:**
  - 67 Tesco offers in active pairs have no fresh price.
  - Targeted expansion and renewal runs selected 0: every one was requested within the last 24h,
    which the reserve exclusion blocks.
  - They become eligible for the 03:40 UTC daily renewal, which now runs rev 19 with pair support.
- **Production** (16:53Z):
  - Tesco fresh 7d 400 (rolling expiry, −7 since 09:05Z)
  - Dunnes 972 (+12)
  - SuperValu 1,604
  - three-retailer priced 226 (−6, Tesco expiries)
  - app-verified priced pairs 275
  - **fully verified three-retailer products 43**

## 22 November 2026 (afternoon) — Pair approvals as Tesco identity support; Dunnes attach batch 2; 205 associations triaged

- **Tesco collector (PR #432, two reviews, APPROVED).** An ACTIVE machine-approved exact pair
  (`barcode-exact-v1`) now acts as DB-verified barcode support for its Tesco side, exactly like a
  catalogue link. It applies only when:
  - the pair's latest review is a machine `exact_product`
  - the other offer is still on the mapping's canonical record
  - every active pair of that Tesco offer states the same GTIN
  - the live page carries the same SKU and GTIN; otherwise the collector records
    `verified_pair_identity_changed` and never reopens anything

  The AI `verified_exact` verdict and every deterministic conflict check are unchanged and still
  required. First prices keep the two-peer floor. INTENDED (owner, 22 Nov: "fix eligible identity
  problems"): proven mappings held only by a canonical-description gap can now reach the
  AI-gated gap route with pair support instead of peers.
- **The 55 approved-but-unpriced Tesco offers:**
  - 21 proven offers held by canonical gaps (`measureExactnessFailed` 16, "candidate does not
    establish full exact canonical identity" 5). This change targets them.
  - 6 proven `ai_uncertain`, 5 unavailable, 4 genuine conflicts.
  - 19 first-price offers (14 never eligible, 5 held). They need a first-price approval and
    two fresh peers, which is unchanged policy.
- **205 barcode associations not on the Tesco record:**

  | Category | Dunnes | SuperValu |
  |---|---|---|
  | Attach-ready | 73 | 25 |
  | Record has another SKU | 44 | 47 |
  | SKU is on another record | 9 | 2 |
  | Both | 0 | 5 |

  - Dunnes attach batch 2, guarded `dunnes-barcode-renewal` attach mode run from the deployed
    image: 59 targets with a DB-bound Tesco reference. **12 attached** (mapping + SKU-bound price).
    Held: 36 `canonical_supervalu_conflicts` (a canonical mixing products, needs a split),
    9 `confirmDunnesSku` holds, 2 excluded category.
  - SuperValu attach: there is no existing guarded SuperValu association-creation path
    (`finalize_store_scrape_product` only refreshes mapped offers), so the 25 are held.
  - Re-point and duplicate cases (107): genuine catalogue conflicts, held.
- **Dunnes renewals:** 4 stale associated Dunnes offers were retried and held again by
  unchanged rules (multipack in title vs structured pack, mixed canonical). The daily Dunnes
  worker continues.

## 22 November 2026 — FIRST MACHINE APPROVALS: 338 active pairs, 43 fully verified three-retailer products

Migration `20261122090000_machine_pair_approvals.sql` was applied by the owner (Supabase history
`20261122090837`; do not reapply). Agent checks:
- the `barcode-exact-v1` policy row is present
- the RPC refuses an unknown policy
- `machine_pair_decisions` returns 200, and DELETE is refused (403)

**Runs** (one-off tasks on the scheduled task definition, image `826376e-prod`,
`~/smie-private/sv-tesco-pilot-20261117/run-machine.sh`):

| Run | Approved | Refused or held |
|---|---|---|
| 1. `APPLY=1 CAPTURE=0` | **153 Tesco–SuperValu** | 3 refused by the database brand check (dry run estimated 156) |
| 2. `APPLY=1 CAPTURE=1` | **123 Tesco–Dunnes + 47 Dunnes–SuperValu** | 1 not proven by capture |
| 3. `APPLY=1 CAPTURE=0` | **11 Tesco–Dunnes + 6 Dunnes–SuperValu** | 2 Tesco–Dunnes refused by the database |

- Run 2 took 162 governed captures (161 Dunnes product-API and SuperValu captures proven).
- Run 3 picked up 18 pairs that run 2 held as `capture_time_invalid`. Cause: the runner
  evaluated with its start-time clock, so captures taken earlier in the same run looked
  future-dated. Fixed in this PR by evaluating at decision time.
- The 3 database brand refusals are false negatives, e.g. "Jacobs" vs "Jacob's". In the database,
  `identity_norm` turns the apostrophe into a space, giving "jacobs" vs "jacob s". Fixing it is a
  policy change (migration); until then they stay held, which is safe.
- **Durable status:** 338 machine approvals, all `active`.
- **As the app classifies them** (comparison-policy over active rows, with fresh prices on both
  sides): 275 verified priced pairs (Tesco–SuperValu 125, Tesco–Dunnes 97, Dunnes–SuperValu 53)
  on 189 products. **43 products are fully verified at all three retailers.**
- **Holds left after run 3:**
  - Tesco–SuperValu 23: shared SKUs, missing Tesco captures, and pack vetoes such as
    "4 x 28g" vs "4 Pots".
  - Tesco–Dunnes 27 and Dunnes–SuperValu 17: shared SKUs, pack unconfirmed, and 5 with no fresh
    origin Tesco page stating the GTIN.
  - 205 associations have their SKU missing from the Tesco catalogue record and need
    association or repair.
- **Prices:**
  - 55 Tesco offers in approved pairs have no fresh price.
  - A targeted run found 0 eligible: they were all attempted in the last 24 hours and held by
    existing identity checks.
  - The daily renewal continues.

## 22 November 2026 00:10Z — #429 merged and RELEASED as 826376e; machine migration awaiting operator

- **#429** was squash-merged as `826376e`, with `validate` green on the PR and on `main`. It had
  two semantic reviews: NEEDS_CHANGES, then APPROVED after fixes:
  - human decisions take precedence
  - capture denials reach the governor
  - a Dunnes–SuperValu pair needs one shared origin, and its Tesco page must state the GTIN
  - brand comparison is whole-word
  - the audit row is bound to its pair
  - reads are paged
- **Image `826376e-prod`:** built by run 44962936190. Branch `ops/image-826376e` was needed
  because aws-prod only allows `ops/image-*` branches. The aws-prod deployment was approved.
  - Rolled out with tofu: web `smie-prod:20`, sqs-consumer `:10`, scheduled task.
  - Schedule `smie-prod-machine-pair-approvals-daily` (06:30 UTC) ENABLED. Until migration
    20261122090000 is applied, the run fails closed at its first audit-table read, before any
    capture or write.
  - Rollback: `f1a12f6-prod` (tfvars backup `~/smie-private/tfvars.before-826376e.bak`).
- **Migration 20261122090000 NOT applied** (probe 404 at 00:00Z). It needs the owner's operator
  route; see `supabase/operator/README-20261122-handoff.md`.
- **Tesco wave 3** (178 barcode-origin Tesco offers without a fresh price; expansion + first price
  + self-evidence): 108 requested, **2 accepted**, 106 held. Collector `freshTotal` 407.

## 22 November 2026 — Machine pair approvals (policy barcode-exact-v1; migration 20261122090000 NOT applied)

OWNER DECISION (22 Nov): routine exact relationships are approved by a tested machine policy, not
per-pair human review. Humans own policy changes and genuine exceptions.

- **Migration `20261122090000_machine_pair_approvals.sql`:**
  - `pair_approval_policies`: append-only, seeded with `barcode-exact-v1`. A new policy is a migration.
  - `retailer_offer_pair_reviews` gains `decision_kind`, `policy_version` and `machine_evidence`.
    A CHECK makes `machine` ⇔ reviewer `machine:<policy>` (no spoofing either way).
  - `record_machine_pair_approval(...)`: SECURITY DEFINER, service_role only, the only machine
    write path. It re-derives in the DB:
    - an active barcode association whose origin is the Tesco offer of the same record
    - same `product_id`, with unshared SKUs
    - the source rows themselves, within the 12-day limit
    It then inserts through the unchanged `validate_offer_pair_review` and stamp triggers, and
    raises on stamped brand, pack, GTIN or own-label contradictions. A model verdict other than
    `exact` is refused.
  - `machine_pair_decisions`: append-only audit of approved, rejected and held decisions.
  - Dunnes `captured_product_api` (its SKU-bound product API URL only) is accepted for binding
    and for durable monitoring.
  - `current_pair_review_status` is otherwise unchanged.
- **Policy** `src/lib/machine-pair-approval.ts` (pure):
  - rejects material contradictions
  - holds on missing or insufficient evidence, a review-tier difference or customer-veto
    disagreement (e.g. "4 x 28g" vs "4 Pots (112 g)")
  - otherwise approves
  - the model is not used in v1 and can only ever hold
- **Runner** `scripts/machine-pair-approvals.ts`:
  - `CAPTURE=1` takes governed captures (SuperValu page, Dunnes API) for associated offers whose
    newest capture is older than 6 days. This keeps monitoring fresh.
  - `APPLY=1` writes approvals and changed holds.
  - Daily schedule `infra/terraform/pair-approvals.tf` (06:30 UTC), applied after the migration.
- **Tests:**
  - 27 policy tests on known wrong mappings (pack, count, brand, flavour, fat, percentage,
    formulation, container, age stage, own-label, NIVEA data error).
  - 13 PGlite tests on the real ledger, durable, barcode and machine migrations: binding,
    refusals, anti-spoofing, append-only, Dunnes API, identity-change suspension.
- **Dry run** (22 Nov, read-only, prod data): 545 associations → 410 candidates →
  **156 Tesco–SuperValu approvable**, 23 Tesco–SuperValu held (shared SKUs, missing captures,
  4 pack-veto disagreements). All Dunnes pairs were held for lack of a direct capture; they need
  the migration plus API captures. 205 associations have the SKU not on the Tesco record.

## 21 November 2026 (late) — Migrations applied; 545 barcode observations stored; tranche 2; 166 pairs prepared

**Migrations applied by the owner** through the ChatGPT-connected Supabase route (owner-verified;
agent REST probes 200 at 21:50Z). Do NOT reapply because the history versions differ from the
filenames. Mapping (by handoff order):

| Source migration | Applied database version |
| --- | --- |
| `20261118120000_durable_pair_approvals.sql` | `20261121213903` |
| `20261120090000_tesco_pending_page_resolutions.sql` | `20261121213914` |
| `20261121090000_retailer_barcode_observations.sql` | `20261121213937` |

`supabase/operator/20261120_resolve_9_historical_pending_tesco_pages.sql` was run in one
transaction: 9 rows in `tesco_pending_page_resolutions`.

- **Barcode evidence stored:** 545 strong observations inserted append-only (rule `barcode-v5`,
  raw bodies hash-checked by the table). `current_barcode_associations`: Dunnes 287 active,
  SuperValu 258 active. The DELETE probe is refused (403). No review rows were written.
- **Tesco tranche 2** (the 8 previously pending-page mappings, rev 18, expansion + first price):
  6 accepted, 2 held (pack exactness + AI rejected; AI uncertain).
- **Direct product captures for pair evidence** (new `scripts/pair-evidence-capture.ts`, governed,
  writes only `retailer_identity_responses` + identity observations, no price/mapping/review):
  - SuperValu: 125 of 125 product pages captured as `captured_product`.
  - Dunnes: product pages return **HTTP 403** (2 probe requests, recorded by the governor as
    denials; stopped there). Dunnes direct page evidence is unavailable from AWS, so Dunnes pair
    reviews are blocked; Dunnes renewals retain the product-API JSON, which is `captured_listing`
    and does not qualify.
  - No identity observations were stored. CORRECTION (22 Nov): this is by design, not a fault:
    `bind_identity_observation` silently stores observations only for offers already in a
    positive pair decision. The REST re-inserts returned 201 but were likewise not stored. The
    retained `retailer_identity_responses` are the evidence.
- **Pair-review package (PROPOSED, private):** `proposed-pair-reviews-BARCODE1.sql` +
  `review-sheet-BARCODE1.md` in `~/smie-private/sv-tesco-pilot-20261117/`: **166 Tesco–SuperValu
  `exact_product` pairs**. Each pair: the SuperValu search returned exactly that SKU for the Tesco
  GTIN, the SKU is mapped on the Tesco canonical, there is an ok/200 Tesco page and a SuperValu
  direct capture within 12 days, and the captured titles pass the strong deterministic checks.
  Excluded: 79 (SuperValu SKU not on the Tesco canonical; needs an association or repair first),
  13 (no Tesco page within 12 days). Earliest evidence 13 Nov 07:47Z, so insert by about
  27 Nov 07:00Z. The reviewer must be a human (existing control); the agent does not insert reviews.
- **Production after** (22:20Z): Tesco fresh 7d **405**, Dunnes 960, SuperValu 1,607,
  three-retailer priced **231**; pair reviews 0; verified exact 0.

## 21 November 2026 (night) — RELEASED f1a12f6; 16 Tesco + 21 Dunnes prices; collector pin rev 18

Owner-authorised (21 Nov): merge #426, approve and deploy build 44637718671, apply the 21
confirmed Dunnes attaches, resume targeted Tesco/Dunnes collection.

- **#426 squash-merged** as `0036c2c` (`validate` green on head `ea886f2`).
- **Build 44637718671 approved** (aws-prod, commit `f1a12f6`, branch `ops/image-f1a12f6`) →
  `f1a12f6-prod` pushed 19:45Z. **Rolled out with tofu**: web `smie-prod:19`, sqs-consumer `:9`,
  scheduled `:9`, 10 cron schedules; services stable, www 200. Rollback: `bf00c5f-prod` is still
  in ECR; tfvars backup `~/smie-private/tfvars.before-f1a12f6.bak`.
- **Tesco collector** `smie-prod-tesco-apify-collect:18` registered (rev 17 + image `f1a12f6-prod`,
  nothing else changed). The daily renewal schedule is re-pinned to `:18` (this PR); before, it ran
  `4db5a9b-prod`, which still had the peer-freshness defect.
- **Tesco targeted runs (rev 18, `APIFY_TARGET_IDS`):**
  - Tranche 1 (30, expansion + first price): 8 accepted, including **all 7 valid first-price
    approvals consumed** before expiry; 18 held (8 unavailable, rest AI/identity).
  - Wave 2 (66 = 58 both-strong barcode mappings + Tesco offers of the newly attached canonicals,
    minus already fresh): evidence mode found 1 eligible; approve mode considered 8, approved 0;
    expansion with first price + self-evidence: 37 requested, **8 accepted**, 29 held
    (measureExactnessFailed/measureConflict 19, identity 6, brand 2, AI 2).
  - The 4 AI-only approval candidates: 0 approved (2 rejected, 2 uncertain).
  - Campaign spend about $2.44 of the $10 cap; Apify account $21.39 of $80.
- **Dunnes attach batch 1 applied** (`ALLOW_ATTACH=1`, runs `1738bd75…`, `0ca81a26…`):
  21 of 21 written, each verified (one Dunnes offer per SKU, on the intended canonical, fresh price).
- **Production after** (21:29Z): Tesco fresh 7d **399** (+16), Dunnes **960** (+21),
  SuperValu 1,607; three-retailer priced **225** (+23 since 19:21Z, +27 since 17:02Z);
  pair reviews 0, verified exact 0.
- **Blocked: migrations.** 20261118120000, 20261120090000 (+ 9-page operator file) and
  20261121090000 are still NOT applied (REST probes 404 at 21:30Z). The protected operator route
  is the owner's ChatGPT-connected Supabase integration; the agent has no DDL path (no DB
  connection string; the local Supabase CLI login is out of scope). Until 20261118120000 is applied
  no pair review can be recorded, so verified comparisons stay at 0; until 20261121090000 is applied
  the 545 barcode observations cannot be stored.

## 21 November 2026 (evening) — Barcode results operationalised: 5 Dunnes prices, evidence re-captured with raw bodies

**Baseline before** (21 Nov 17:02Z, `baseline.mjs`): Tesco fresh 7d 383, Dunnes 934, SuperValu 1,607;
three-retailer priced 198; pair reviews 0; verified exact 0.

**Tesco release.** Build run 44637718671 is still `waiting` on the `aws-prod` environment
(reviewer `supermarket-ie`). It builds `f1a12f6` (#422) from branch `ops/image-f1a12f6`; `validate`
passed on that commit. Production runs `bf00c5f-prod` (web, sqs-consumer and scheduled task
definitions). The image adds #420 (self-evidence, flag OFF), #421 (peer-freshness fix +
`APIFY_TARGET_IDS`), #419 and #422 (tolerates the unapplied pending-page migration). `main` is
two Dunnes-only commits ahead (#423, #424); those scripts run as bundles, so this image is enough
for Tesco. After approval: roll out with tofu (worker + web tags), then the 7 valid first-price
approvals (expire ~22 Nov 11:10Z) and the 58 both-strong Tesco mappings via `APIFY_TARGET_IDS`.

**Dunnes barcode renewal (PRODUCTION WRITES: 5 prices).** New `scripts/dunnes-barcode-renewal.ts`
(bundled one-off ECS task, governed): renews exactly the listed existing Dunnes offers whose SKU
the GTIN search returned for the same canonical's Tesco GTIN. Each offer is re-read (same id,
SKU, canonical, no 7-day price), one governed product-by-SKU request, `confirmDunnesSku` against
the Tesco title/brand, then the existing `finalize_dunnes_discovery_product` and retained body.
No replacement search, no re-pointing. Run `06446490-b5cd-45c6-b885-cfca3351ed0c`: 12 targets
(Ben's excluded: its SuperValu offer is own-label rice), 5 written (Tayto Mighty Munch, Brennans Be
Good Wholemeal, Flahavan's GF Oats, Brennans Chia 800g, Colgate Max Fresh), 7 held by unchanged
rules (structured pack 74.6 vs 74 g, title multipack vs structured pack, SKU shared by two
offers). 4 of the 5 are now fresh at all three retailers.

**Raw evidence made durable.** Runner now emits each response body (brotli+base64) with its
sha256. Re-captured the 427 barcodes strong at either retailer plus the 4 previously unparseable:
431/431 captured, 0 errors, 868 bodies, all 868 hashes verified, classification unchanged for
every previously classified barcode (0 tier/SKU changes). 545 strong observations (Dunnes 287,
SuperValu 258) are insert-ready and pass migration 20261121090000 in PGlite as service_role.
Raw logs: `~/smie-private/sv-tesco-pilot-20261117/bcap-recapture.log` (CloudWatch keeps 14 days).
Migration 20261121090000 (still NOT applied) now stores `response_body` and CHECKs that it hashes
to `response_sha256`. Operator order: `supabase/operator/README-20261121-handoff.md`
(20261118120000, 20261120090000, the 9-page resolution, then 20261121090000). Probed 17:20Z:
none applied.

**225 association opportunities classified (read-only).** Dunnes: attach 40, attach-after-split
54, repoint 9, split 25, duplicate-listing review 9, duplicate canonical 6, owner conflict 3.
SuperValu: attach 2, attach-after-split 23, repoint 7, split 35, duplicate-listing review 5,
duplicate canonical 5, owner conflict 2. "Split" cases are canonicals mixing different products
(e.g. Gem Granulated Sugar with Complimints, TK Red Lemonade with 7Up Pink). The Dunnes attach
batch was dry-run through the attach mode of the same script after the final review's fixes
(reference read from the retained Tesco provider item, SuperValu brand/pack/own-label guard,
category exclusion, dedupe, finaliser result checked): 35 targets with DB-bound Tesco evidence
(5 of the 40 have a GTIN only from the private catalogue JSONL), 21 confirm, 7 of which would
be new three-store products immediately. Applying needs `ALLOW_ATTACH=1` plus owner
authorisation. Nothing written.

**Pair-review readiness (117 strong at both).** 51 need an association first (Dunnes or
SuperValu SKU not on the canonical); 66 are mapped at both but have no retained product capture
within 13 days at Dunnes and/or SuperValu (`retailer_identity_responses`, `captured_product`); 98
have a Tesco page within 13 days. Pair reviews also need migration 20261118120000. Readiness file:
`~/smie-private/sv-tesco-pilot-20261117/pair-readiness-both-strong.json`.

**Baseline after** (21 Nov 19:21Z): Tesco 383 (unchanged), Dunnes 939 (+5), SuperValu 1,607;
three-retailer priced 202 (+4); pair reviews 0; verified exact 0. Costs this session: Apify $0;
about 1,000 governed retailer requests (868 search + ~150 product-by-SKU) on 9 one-off Fargate
tasks. Final review of #426: APPROVED (`semantic-review/2026-11-21-180411-pr-426.md`); its
renewal-script findings are fixed.

## 21 November 2026 — Barcode-led three-retailer discovery (read-only; migration 20261121090000 NOT applied; NO writes)

Branch `feat/barcode-led-matching`. Tesco Apify items carry a manufacturer GTIN.
Dunnes and SuperValu expose no barcode field, but their public storefront search
resolves an exact GTIN to a single SKU. This is DISCOVERY evidence ("SKU found
by GTIN search"), distinct from "GTIN returned by retailer". A Tesco-derived
GTIN is never independent Dunnes/SuperValu identity evidence by itself.

**Built (not deployed, nothing written):**
- `src/lib/barcode-matching.ts` (pure): GS1 check digit; `normaliseGtin` rejects
  GTIN-14 packaging indicators 1–8, variable measure 9, restricted circulation
  (EAN-13 02/04/2x, EAN-8 0/2, UPC-A 2/4) and coupons (98/99, UPC-A 5); unpads
  zero-padded GTIN-14 to GTIN-8/12/13; query forms EAN-13, EAN-8, UPC-A as
  "0"+12 and 12. `assessBarcodeHit` tiers each hit:
  - held: brand mismatch, unreconcilable pack or count, a different member of
    a mutually exclusive variant group (sugar, fat, salted, smoked, decaf,
    bread colour, cheese/curry strength, smooth/crunchy, still/sparkling,
    chocolate type), different percentages/SPF on both sides (2% vs 1%,
    SPF 30 vs 50), SKU equal to the query, any item without a SKU
  - review: partial brand, pack unconfirmed, substitution, an extra product
    word on one side (incl. range words such as Original, Classic, Limited
    Edition, Fresh, Large), a variant member or a non-pack number stated on
    one side only or differing, a one-sided "Multipack" unless both
    titles state the same count, two different containers (pouch vs jar,
    bottle vs can), title agreement < 0.6
  - strong: none of the above — same brand, same product words, same variant
    and number statements, confirmed pack
- `scripts/barcode-search-capture.ts`: thin ECS runner, governed by
  `withRetailerRequestSlot`; non-200 responses are errors and 200 challenge
  pages (non-JSON / wrong shape) are governed denials, never not-found; records
  every query form; exits 2 on a breaker stop. Parsing/merging lives in
  `src/lib/barcode-search-response.ts` (bundled with esbuild, governor
  external, since the deployed image predates it). Classification runs
  locally. Raw evidence is kept in the private store, not the repo.
- Proposed migration `20261121090000_retailer_barcode_observations.sql`
  (NOT applied): append-only `retailer_barcode_observations` and
  `retailer_barcode_association_reviews`, view `current_barcode_associations`
  (active / stale_needs_reverification / suspended_sku_changed /
  suspended_no_longer_found / needs_review / held / not_found). Records GTIN and
  provenance, Tesco source SKU, resolved SKU, endpoint, query form, evidence,
  identity outcome, last-verified time. Tier is bound to its reasons by CHECK;
  a review is bound to its observation's (gtin, store, sku) by composite FK.
  service_role select+insert only. 42 tests (library, response parsing and governor classification, PGlite).

**Read-only results (1,288 branded Tesco GTINs: pilot 200 + full 1,088; 445
Tesco own-label GTINs excluded, since they cannot exist elsewhere).** Negative
controls: 6 own-label GTINs returned 0 at both retailers; neighbour GTINs
resolved to different real products (exact-barcode dependence).

| | Dunnes | SuperValu |
|---|---|---|
| strong | 286 | 258 |
| — confirms existing mapping | 140 | 179 |
| — conflicts with existing mapping (wrong mapping found) | 43 | 47 |
| — new relationship | 94 | 25 |
| — SKU owned by another canonical | 9 | 7 |
| review / held / not found | 506 / 69 / 423 | 566 / 112 / 348 |

Rule versions 3–5 (after two further reviews): strong also requires the same
product words on both sides (Dairy Milk vs Dairy Milk Caramel is review), the
same variant statements, and the same non-pack numbers (2% vs 1% is held).
Strong fell from 610→286 (Dunnes) and 602→258 (SuperValu); most moved rows are
descriptive wording differences
("Heinz Spaghetti In Tomato Sauce" vs "Heinz Spaghetti") that a human can clear
in review, but some are real ambiguities (River Rock vs River Rock Refresh).
Rows sum to 1,284; 4 full-run log lines were unparseable and need re-capture.
Strong at both retailers: 117 (58 without a fresh Tesco price; 50 already fresh
at all three). Independent validation: 30 random both-strong triples under the
looser v2 rules were all manually confirmed as the same product (Open Food Facts
agreed on ~13; the rest had no usable record). Strong existing-mapping
confirmations with a stale Dunnes price: 13 (SuperValu 0); the existing
`stale_dunnes` renewal selects its own cohort and takes no target list, so
renewing exactly these needs a small target-list input in a future image. Examples of wrong existing mappings: Elvive→Pantene
or Herbal Essences, Carmex→Vaseline, Dentastix 21→4-pack, Andrex 24→4 rolls,
Club Orange 500 ml→1.75 L, Avonmore Fresh→Light Cream, Dr Oetker 100→72 cases.
A known retailer data error: SuperValu NIVEA Crème Soft resolves to "Clay
Fresh" (tier review).

**Not done / gated:** no associations, mapping repairs or new prices written.
New relationships and conflicts need owner approval of the write process and
migration 20261121090000. Tesco prices for the both-strong products need the
pending build approval. Comparisons remain unverified until independently
approved through the existing pair-review path.

## 20 November 2026 — Recovery tranche 1: results and corrected gap counts

**Corrected cohort counts.** The 19 Nov one-gap figures (241 missing only Tesco, 168 missing only Dunnes) came from
a selection script that used the defective `store_products -> latest_prices` embed. Re-measured per offer on the
same 947 eligible SV-led products (20 Nov ~11:30Z):

| Group | Count |
|---|---|
| Three-store fresh, identity-consistent | 126 |
| Three-store fresh, identity-inconsistent (different products on one canonical) | 36 |
| Missing only Tesco | 279 |
| Missing only Dunnes | 146 |
| Missing both | 359 |

"Consistent" is a deterministic estimate (brand, stated pack, variant, title), not an approval. Site-wide
three-store-priced products: 193 (the baseline script was not affected).

**Production metrics** (before = 19 Nov baseline, after = 20 Nov ~11:20Z):

| Metric | Before | After |
|---|---|---|
| Tesco fresh 7d | 385 | 383 |
| Dunnes fresh 7d | 920 | 926 |
| SuperValu fresh 7d | 1,604 | 1,607 |
| Three-store priced | 192 | 193 |
| Verified three-store comparisons | 0 | 0 (no pair reviews applied) |

**Dunnes: new prices written this tranche.**
- Stale renewal (`FOCUS=stale_dunnes`) wrote 4:
  - Ecover 750ml, Comfort Sunshiny Days 930ml and Tayto Waffles 31g, each by existing-SKU re-confirmation.
  - Thai Gold Rice Noodles 400g, re-pointed from a 404 SKU to 100700535.
- Brand walk (`FOCUS=brand_walk`, PR #423) wrote 7, the last 5 under the fixed numeric rule:
  - Hellmann's Buffalo Ranch 430ml, Blue Cheese Ranch 430ml and Ketchup 430ml
  - Volvic Touch of Fruit Apple & Blackcurrant 1.5L, Peach & Raspberry 1.5L and Lemon & Lime 750ml
  - Ella's Kitchen Pear & Apple Baby Rice 120g (see the decision below)
- Tranche total: 11 Dunnes prices. 6 of those products now have fresh prices at all three retailers (Comfort
  Sunshiny Days, Hellmann's Blue Cheese Ranch and Ketchup, the three Volvic). The window-by-window brand-walk yield
  was 7 of about 225 targets.
- The daily Dunnes worker renews by NAME SEARCH. It logs `no_search_results`/`no_confident_match` for SKUs that the
  product API still serves with a current price, so SKU-bound renewal is the right fix.
- Of 47 stale targets: about 14 SKUs are delisted (404). Most others fail strict word or multipack rules: Dunnes
  titles such as "Pringles 12 x 40g" at €1.10, and "Pan" vs "Bread".
- The brand walk finds the full brand range, but most targets are genuinely not stocked by Dunnes in that exact
  pack/variant. Window 0 yielded 2 of 150.
- **Defect found and fixed (PR #424).** The word check dropped bare numbers, so "4+ Months" vs "6+ Months" passed.
  All 12 Dunnes writes from 19–20 Nov were re-checked: 11 pass the fixed rule.
- **OWNER DECISION:** Ella's Kitchen (Dunnes SKU 100777358) would now hold. It is very likely the same product
  relabelled from 4+ to 6+ months, but that was not proven. No production data was changed.

**Tesco:** 0 new prices. Everything waits on the collector image (build run 44637718671, `f1a12f6`, awaiting
aws-prod approval). Targeted lists are prepared from a read-only replay of retained pages with correct peers:
- 30 to collect now: proven mappings that pass the deterministic gates or were unavailable, plus the 7 valid approvals.
- 4 to approve, AI only (no provider request).
- 8 to collect after the pending-page migration.

Known mismatches are excluded (Odlums Pancake vs Wholemeal mix; Glade).

**SV–Tesco pair reviews:** a 41-pair batch-2 package (review sheet + proposed SQL, private) is ready. It needs
migration 20261118120000 and the owner's review. Evidence is valid until about 1 Dec.

## 20 November 2026 — Historical pending-page terminal resolution (migration 20261120090000 NOT applied)

Ten of the 99 "proven but expired" Tesco offers are blocked forever by `pending` pages from
orphaned 1–9 Nov runs. The reserve RPC and the Apify selector exclude a URL with a pending page
of ANY age, and until now no procedure resolved one.
- Migration `20261120090000_tesco_pending_page_resolutions.sql`:
  - Adds an append-only ledger, `tesco_pending_page_resolutions`. It holds one row per page
    with the page's FULL original row as `page_snapshot`. A trigger refuses UPDATE and
    DELETE, and service_role has SELECT only.
  - Adds `tesco_internal.resolve_historical_pending_page(page_id, expected_url,
    expected_created_at, reason>=40)`, restricted to the postgres bridge. The page must be
    pending, at least 7 days old, an exact match on URL and created_at, with no live lease
    for its run and no active supervisor.
  - Re-creates `apify_reserve_tesco_request` verbatim except that a RESOLVED pending page no
    longer blocks. The 24h window is unchanged. The Apify selector mirrors this and tolerates
    the table being absent.
  - The page row is never touched, and no price, receipt, mapping, lease or budget changes.
    The supervised collector still treats these URLs as held.
- Operator handoff: `supabase/operator/README-20261120-handoff.md`, in order:
  1. durable approvals `20261118120000`
  2. this migration
  3. `supabase/operator/20261120_resolve_9_historical_pending_tesco_pages.sql`, which
     resolves 9 explicitly named pages in one transaction and verifies the result
- The ledger FK is `on delete restrict`: deleting a `scrape_runs` row that owns a resolved page now fails (pages cascade from runs). Nothing deletes runs today; a future retention job must account for it.
- Run the operator file as ONE script in ONE session (its assertion then rolls back any partial state).
- Glade (253094431) is excluded because its SV and Dunnes offers are different products.
  The other 9 have consistent SV, Dunnes and Tesco titles, and their last completed Tesco
  page had no identity reasons. After step 3 they are re-fetched by a targeted run
  (`APIFY_TARGET_IDS`) under every normal gate.
- Tests: `src/lib/tesco-pending-resolution.test.ts` (7, PGlite, REAL migrations):
  - the page stays byte-identical, and the ledger is append-only
  - the mapping is selectable and the reserve succeeds only after resolution
  - each refusal case is covered: not historical, expectation mismatch, not pending, short
    reason, double resolution, live lease, and service_role

## 19 November 2026 (late) — PEER-FRESHNESS DEFECT found and fixed; 01:37Z first-price run DISABLED; targeted queue

**Production finding.** The PostgREST embed `store_products?select=...,latest_prices(...)`
relates through the canonical product, not the offer. Each offer row is returned once
per priced offer on the product, carrying THAT other offer's `observed_at`/price
(reproduced 19 Nov on product 2f5bb2df: the Tesco, Dunnes, SuperValu and Aldi rows
each came back twice, with the SuperValu and Dunnes prices).
- `tesco-apify-collection.ts` used this embed for peer ranking (`freshPeerStores`) and
  `attachFreshPeers`. A stale Dunnes/SuperValu offer therefore counted as a FRESH peer
  whenever any other offer on the product was fresh.
- This weakened the "both fresh peers" first-price rule and renewal peer support.
  Peer brand, pack and title checks were never relaxed.
- Measured impact: of the 31 live first-price approvals (all `canonical_gap_plus_ai`),
  only 7 have a truly fresh Dunnes AND SuperValu offer. The other 24 have fresh
  SuperValu and a title-identical Dunnes offer whose price is more than 7 days old.
- Action:
  - The one-off schedule `smie-prod-tesco-first-price-20261120` (01:37Z) was set to
    DISABLED. It was not deleted. The prior definition is saved at
    `~/smie-private/sched-first-price-20261120.before-disable.json`.
  - The 24 cannot be revoked from service_role, which has SELECT only and no revoke
    RPC. With the fix they are not selectable and expire unconsumed (~22 Nov 11:10Z).
  - The 7 run on the fixed image.
  - The daily renewal stays on, because pausing it would lose about 70 renewals a day.
- Fix (this PR): `loadFreshPeerOffers` reads `latest_prices` by each offer's
  `store_product_id`. Both call sites use it. Verified read-only against production:
  the fixed helper returns 7 of 31.
- Other offline scripts still use the embed: `tesco-retained-review`,
  `tesco-enrichment-proposal`, `tesco-held-enrichment-review` and untracked local
  scripts. They are read-only, but their "fresh peer" figures are over-stated. Never
  use that embed for per-offer freshness.

**Targeted queue.** `APIFY_TARGET_IDS` (comma-separated Tesco mapping UUIDs, strict
parse, fails closed) restricts every mode (evidence, approve, expansion, renewal) to
those ids (worked in list order, except renewal, which keeps oldest-observation order; an empty list matches nothing). Every other eligibility rule still applies, and it replaces
the recovery-queue file for that run. This fixes the 19 Nov run where only 2 of 29
requests reached the intended cohort.

**Accuracy finding (the 241 "missing only Tesco").** A read-only diagnostic joined
each record's canonical, Tesco mapping, latest Tesco page, pending/approval state,
SV/Dunnes titles and the retained Tesco catalogue (7,084 items, 14–15 Nov):

| class | n |
|---|---|
| live first-price approval | 7 |
| historical pending-page block | 10 |
| shared SKU (needs resolution) | 68 (+6 with a catalogue lead) |
| temporarily unavailable | 14 |
| wrong SKU, no catalogue candidate | 47 |
| generic canonical, no candidate | 38 |
| AI uncertain/rejected | 16 |
| catalogue "replacement" lead | 18 |
| conflict, but catalogue confirms mapping | 5 |
| generic hold, catalogue confirms mapping | 4 |
| no evidence / other | 8 |

Most of the "replacement" leads come from a generic canonical's Tesco-derived EAN, and
the canonical's SV and Dunnes offers are DIFFERENT products. Examples:
- "BBQ Sauce": Chef Smokey (SV) vs Heinz Sweet (Dunnes)
- "Bran Flakes": Kellogg's (SV) vs Dunnes Stores
- "Curry Powder": Schwartz Medium (SV) vs Schwartz Hot (Dunnes)

None is a valid repair. A Tesco price on such a record would not make an accurate
three-store comparison, so the "192 three-store-priced" figure over-states accurately
associated products.

## 19 November 2026 — Dunnes SKU-confirmed discovery (PR #419): 6 Dunnes prices written

The August Dunnes discovery pipeline stays OFF. It wrote mappings and prices
from search listings and allowed ±5% "alternative" packs. It is replaced by an
operator-run, SKU-bound path: `scripts/dunnes-sku-confirmed-discovery.ts`
plus `src/lib/dunnes-sku-confirmation.ts`, which has 21 tests.

- A candidate from Storefront search is accepted only after a
  product-by-SKU API confirmation:
  - the brand is confirmed
  - the structured pack is compatible
  - every reference word appears in the Dunnes title, ignoring connectives
  - no qualifier (light, zero, free…) appears on one side only
  - multipacks match exactly (same count and unit)
- Evidence is stored in `retailer_identity_responses` as a captured_listing.
  Prices are written as `dunnes_direct`.
- Sharing a canonical record is never treated as identity evidence.
- Yield:
  - Canonical-name search: 0 of 175.
  - SuperValu-title search: about 2 of 150. That loop was stopped.
  - Focused mode `FOCUS=need_dunnes`: 4 of 22. It targets canonicals with
    fresh SV and fresh Tesco prices and no Dunnes SKU, and requires the SV
    and Tesco titles to be identity-consistent first. Both titles are used
    as references, and records rejected in the last 7 days are excluded.
    The focused cohort is now exhausted (0 targets left).
- The 6 Dunnes SKUs written on 19 Nov, verified in `latest_prices`:
  - 100700386 Walkers Ready Salted 6x25g
  - 100326848 Walkers Prawn Cocktail 6x25g
  - 100333128 Knorr Sundried Tomato & Herbs Paste 165g
  - 100742830 Green Isle Mushy Peas 750g
  - 100285187 Comfort Honeysuckle & Sandalwood 1.44L
  - 100334588 Hellmann's Chunky Burger Sauce 430ml
  Three of them (Green Isle, Comfort, Hellmann's) now have fresh prices at
  all three retailers. These are NOT verified comparisons: 0 pairwise reviews
  exist. Hellmann's Tesco €5.30 vs €3.50 elsewhere warrants a pack check of
  the Tesco mapping before any review.
- Baseline after (19 Nov ~21:30Z) versus before this phase:
  - Tesco fresh 7d: 385 (was 387)
  - SuperValu: 1,604 (was 1,604)
  - Dunnes: 920 (was 911)
  - 2+ retailers: 933 (was 930)
  - All three: 192 (was 188)
  - Verified exact: 0
- Remaining Dunnes "missing only Dunnes" gaps (168): no Dunnes SKU 131,
  shared SKU 18, stale 19. The search-based approach is exhausted for the
  focused cohort. The rest need a different source, such as a catalogue
  walk by category or barcode.
## 19 November 2026 — Tesco self-evidence first price (flag-gated, default OFF, NOT deployed)

Owner-approved principle (19 Nov): a Tesco first price may be accepted without
fresh SuperValu and Dunnes prices, provided Tesco's own source establishes the
SKU, identity, pack, variant and current price with no material
contradictions. It is implemented as a separate, guarded path, and the
existing identity checks are not disabled.

- Flag `APIFY_FIRST_PRICE_SELF_EVIDENCE=1` on the collector, OFF by default.
  It applies in the evidence, approve and expansion modes. With the flag off,
  behaviour is unchanged: two fresh peers that each independently match are
  still required.
- `selfEvidenceFirstPriceReasons` (`tesco-hold-reentry.ts`) is a set of
  positive checks only. Missing evidence is a reason to hold.
  - The mapping is unproven, with a single SKU.
  - Manufacturer brand only: no own-label mapping, canonical brand present,
    and the source brand is not Tesco, Dunnes or SuperValu.
  - The canonical, mapping and source brands agree.
  - The Tesco SKU and the product's own URL are used.
  - Tesco states a GTIN, and every recorded barcode (mapping GTIN, canonical
    EAN) agrees with it.
  - The canonical name STATES the same pack total as the page. The structured
    measure is present and agrees. Stated counts agree. The original mapping's
    pack and count agree.
  - No variant or formulation conflict against the canonical or original
    mapping title.
  - Title support on both the canonical and original mapping titles.
  - The item is available, priced in EUR, with price > 0.
  - Every present fresh peer must not contradict: brand, pack, count, variant,
    title or barcode. A peer that only omits its pack is tolerated.
- `independentExactIdentity` accepts that in place of the two-peer floor only
  when the evidence carries `selfEvidenceFirstPrice` and every check passes.
  - The flag is never set for a proven envelope.
  - The canonical-gap route ignores self-evidence and keeps its two-peer floor.
  - Self-evidence needs a FULL deterministic pass.
  - The AI `verified_exact` verdict, the single-use evidence-bound approval
    and the live fingerprint recheck are unchanged.
  - The route is labelled `self_evidence_plus_ai`, both on the approval
    assessment (`self_evidence: true`) and on the collection method.
- Code only: the DB approval and finalise RPCs never checked peers (migration
  20261113090000). No migration is needed.
- Comparison claims are unaffected. Sharing a canonical record is not identity
  evidence, and "Exact match" still needs pairwise approved reviews (#417).
- Scope: this path helps unproven Tesco mappings on canonicals that lack two
  matching fresh peers. It does NOT unlock the 241 SV-led "missing only Tesco"
  records. Those already have both peers fresh, and their holds are
  deterministic (brand, measure or formulation conflicts, or generic
  canonicals).
- Tests: `src/lib/tesco-first-price-self-evidence.test.ts` (32), including
  PGlite end-to-end runs on the REAL migrations:
  - flag off: never requested or priced
  - flag on: evidence, then approval, then price, with the approval consumed
  - an AI that is not exact gives no approval
  - a drifted live page holds and leaves the approval unconsumed
- Deploying needs a collector image build (owner's aws-prod approval), a new
  task-def revision, and then a deliberate flagged run.
- Independent semantic review (`semantic-review/2026-11-19-211235-pr-420.md`)
  found no bypass and confirmed flag-off behaviour is unchanged. Fixed after
  review:
  - exact identity-word coverage in both directions, so an added variant such
    as "No Added Sugar" or "Spicy" holds
  - retailer sub-brands (Finest, Stockwell and similar) and spaced retailer
    names are not manufacturer brands
  - proven mappings are excluded from the cohort
  - no request is spent where the canonical states no pack
  OWNER DECISION (20 Nov): APPROVED. Tesco's own directly captured GTIN is
  barcode evidence for a verified Tesco-ONLY offer, with no independently
  sourced barcode required. It does NOT establish cross-retailer equivalence,
  and a Tesco-derived canonical EAN never counts as independent corroboration
  (it may only agree or conflict). Every other source, SKU, brand,
  formulation, pack, identity, duplicate and conflict check is unchanged.
- Measured reach (read-only, 19 Nov): 213 resolved Tesco mappings are
  unproven, never observed, manufacturer-branded, single-SKU and have a stated
  canonical pack.
  - 39 have no fresh peer. Self-evidence could price them, but that adds
    Tesco-only coverage, not three-store coverage.
  - 174 already have both peers fresh. Self-evidence helps only where those
    peers failed corroboration while the deterministic gate passed.

Tesco "proven but expired" cohort (99 of the 241), measured 19 Nov from each
mapping's latest page: these are NOT idle renewals.
- 10 are blocked by historical `pending` pages (1–9 Nov). These are preserved,
  and closing them needs an owner-approved procedure.
- 9 are unavailable or have no regular price.
- About 80 are held by the CURRENT gate on their latest page:
  - measureExactness 20
  - ai_uncertain 12
  - brandConflict 10 or more
  - formulation 9
  - measureConflict 7
  - generic canonical 11 or more
  These prices were accepted under older rules. They need SKU rediscovery or
  reviewed canonical repair, not more requests.
- A 19 Nov expansion run (task b21fdc7e) was stopped after 29 requests,
  0 accepted. It followed the built-in recovery queue, not this cohort.

## 18 November 2026 — Durable pair approvals (PR #418, migration 20261118120000 NOT applied, NOT deployed)

Owner priority before scaling matching. Once independently verified, a pair
approval persists while both identities stay unchanged. Daily price refreshes
need no manual re-review. An identity change, SKU reassignment or reuse, or
stale monitoring evidence suspends the match until a human re-reviews it.

- Approval (unchanged): a human decision with full, fresh, offer-bound
  evidence, checked by `validate_offer_pair_review`. A new `zz_` trigger
  stamps each side's SKU and a database-computed identity PROJECTION:
  - included: normalised title, brand, manufacturer, mpn, GTIN, structured
    pack, variant, flavour, formulation, ingredients
  - excluded: description, price
  A positive approval whose evidence has no usable identity (title and brand)
  is REJECTED at insert.
- Monitoring evidence:
  - SuperValu/Dunnes: immutable `retailer_identity_observations` (hash plus
    parsed identity, no body, parser v3, title required). The SuperValu worker
    offers one per successful daily direct page with no extra request.
  - The database stores it only for offers in a positive pair decision, and
    only when the identity changed or after 3 days (otherwise silently
    skipped).
  - It binds to the offer AS IT IS NOW (store, store_sku, store_url, direct
    URL), accepts live times only, and computes the projection.
  - Trust root: the price worker (service role), as for prices.
  - Tesco: existing ok/200 `tesco_direct_collection_pages` for the EXACT
    product URL (no SKU substring match). A new index on
    (requested_url, created_at).
- `current_pair_review_status(p_now, p_active_only)` covers the latest positive
  decision per pair. ACTIVE only when, per side:
  - the current store_sku equals the approved SKU and no other offer reuses it
  - NO observation since the approval evidence differs on any attribute stated
    in both (STICKY: a change that later reverts stays suspended until a new
    review of fresh evidence; an attribute missing from one source is not a
    change)
  - the latest usable observation is ≤ 14 days old
  - the review is ≤ 365 days old
  Otherwise it returns `suspended_sku_changed`, `suspended_identity_changed`,
  `suspended_no_recent_evidence`, `suspended_unmonitorable` or
  `expired_needs_review`. Automation can only keep or suspend.
- App: `getCurrentPairReviews` pages the ACTIVE rows (`monitored: true`,
  evidence time = latest observation). If the function is absent (PGRST202 /
  42883) it falls back to the 14-day ledger. Other errors fail closed, and the
  failure is cached for 60 s. `validPairReview` allows a monitored review up
  to 365 days old; evidence is still ≤ 14 days.
- Deploy order: migration, then worker image, then web. Any order is safe
  (fallback; old workers write nothing). Do not approve pairs before the
  migration (no stamps). Let the worker run at least a day before relying on
  monitoring.
- Tested: 14 PGlite tests on the REAL ledger, identity-response and new
  migrations:
  - stamping and rejecting an unmonitorable approval
  - staying active beyond 14 days; stale suspension
  - cosmetic vs material title change; sticky after revert
  - a re-review of fresh evidence clears it; stale re-review does not
  - ingredients change; Tesco page change; SKU-substring page ignored;
    missing GTIN is not a change
  - SKU reassignment and reuse; 365-day expiry
  - gating and dedupe; binding and immutability; the service role cannot
    write approvals
- Second-review fixes:
  - A contradicting observation is checked even without a brand (usability
    only gates freshness).
  - Numeric casts are guarded (`identity_num`): malformed data never breaks
    the status read.
  - Pack amounts are rounded.
  - A SKU change seen in observations is sticky even if reverted.
  - Tesco is matched on the exact requested_url (index usable).
  - Paging runs until an empty page.
  - Recent NEGATIVE (not_comparable) decisions still come from the 14-day
    ledger beside durable positives, so "different product" safeguards are
    unchanged.
- Known limits:
  - The Tesco projection has no ingredients on Apify pages.
  - A Tesco SKU reassignment that is reverted between pages is not detectable
    (no store_products history).
  - Changing a projection function needs a re-stamping migration, otherwise
    affected pairs suspend (fails closed).
  - Tesco pairs need a Tesco page ≤ 14 days old.
  - There is NO Dunnes observation writer yet, so Dunnes-side approvals keep a
    14-day life until the product-by-SKU route is approved.
  - Observation `identity` and `body_sha256` come from the worker (trust root),
    as do prices.
  - `identity_norm` treats "&"/"and" and "/"/space as different, and drops
    ø/æ/ß: these over-suspend (fail closed). Follow-up.
- A ledger negative is used only when it is the latest review of its pair.

## 18 November 2026 — Verified comparisons between a SUBSET of retailers (PR #417, NOT deployed)

Owner-agreed policy. A verified comparison may cover a subset of retailers;
every other retailer's price is identified as indicative. This SUPERSEDES the
17 Nov rule that a claim needs every pair among ALL compared stores.

Why: under the old rule ONE unreviewed offer (e.g. Dunnes) made every offer in
the group Unverified, so approving the SuperValu↔Tesco pilot would have shown
nothing to customers.

- `classifyOfferGroup`:
  - The largest PAIRWISE approved-exact set is labelled Exact match.
  - Other offers are labelled by their own relation to it: Different, Similar
    or Unverified.
  - Contradictions fail closed. An approved review contradicted by stated facts
    (own-label, differing pack, variant), or exact-linked offers with a
    difference between them, suspends EVERY connected approval, including via
    retailers outside the compared stores.
  - `deterministicDifference` is now symmetric. It was order-dependent, a
    pre-existing gap.
- `compareBasket`:
  - Verified stores are the complete stores Exact on every line, re-asserted
    with `allPairsExact`, so the same stores are verified on every line.
  - Returns `verifiedStores`, `indicativeCompleteStores` and `cheapestTied`.
- Ties:
  - The wording never says "cheaper" on equal totals.
  - `recommended_store`, the reprice `bestSingleStore` and share/saved-list
    crowns are withheld on a tie.
- `verifiedClaimText` is the ONE wording: it always names the verified stores
  and names other complete stores as indicative. Used by:
  - household shop rationale and card
  - lightweight agent `compare_shop_stores` (outputs `verified_stores`,
    `indicative_complete_stores` and `verified_tie`; no store named on a tie;
    description updated). `get_current_price` matches now carry
    `best_price_basis`.
  - reprice and SplitRecommendationCard (false "already cheapest" and "best
    value" texts fixed)
  - share page and SavedListView, whose claims are scoped with a note that only
    those stores are compared
- List lines: new `partially_verified` state with per-store labels. ProductCard
  names the verified stores and marks the rest unverified.
- Client-supplied item labels are downgraded on `/api/lists` POST and
  `/api/share` (`downgradeClientItemLabels`).
- Weekly totals: products sold by one store never support a "Verified" total.
- Also fixed (pre-existing):
  - The household-relevance notice now compares the last paid price with the
    SAME store only (it was any store's lowest price).
  - Task-watch notices now say "lowest listed price … not verified as
    identical".
- `/compare/[matchup]` (e.g. tesco-vs-dunnes) no longer crowns a winner from
  unverified prices. It ranks ONLY products whose two offers are both Exact match
  (`buildMatchup`) and lists every other shared product with each retailer's
  title, price and label, unranked. Its title is no longer "Which is Cheaper?".
  Products now only need to be sold at the two stores (the old page needed all
  three main stores), so the shared-product count rises. Known limits: offers
  are classified against every retailer's offer (an approved pair can stay
  unranked if a third retailer's review conflicts); a review-ledger read
  failure renders "none verified" and is cached by ISR for up to 12 h (fails
  closed); the unverified list shows the first 60 by category.
- Still unscoped and flagged: the unused `src/components/ProductPrices.tsx`
  "Cheapest" badge, and `src/lib/blog.ts` copy.
- Eve (`agent/`, rollback-only) is unchanged and always indicative.

## 17 November 2026 — Direct-capture diagnostics (2 authorised requests) + SuperValu capture fix (PR, NOT deployed)

DIAGNOSTICS: exactly 1 SuperValu + 1 Dunnes GET for pilot pair #1 (Schwartz Mild
Chilli Powder 38g).
- How they ran: a one-off ECS task on the existing `smie-prod-scheduled` task
  definition (worker image b9b1a92-prod, AWS egress), each request through
  `withRetailerRequestSlot`. Command override only; no new image, task def or infra.
  A dry run loaded the modules first with 0 requests.
- Writes: only the governor's slot bookkeeping. No price, receipt, mapping or
  evidence row. Script: `scripts/diagnostics/direct-capture-diagnostic.mjs`
  (+ `run-direct-capture-diagnostic.sh`).
- SuperValu 1020898000:
  - Fetch: 200, no redirect, final URL equals store_url, 1.47 MB HTML.
  - The production parser read sku "1020898000" (a string) and the title, yet
    `captureIdentityResponse` returned null.
  - ROOT CAUSE: the JSON-LD block is an Organization with no SKU, and
    `sources()` in `retailer-identity-response.ts` sliced `__PRELOADED_STATE__`
    to the script's LAST "}", while more script follows the assignment, so
    JSON.parse failed. The price parser uses a balanced scan and succeeds.
  - DB inserts are NOT failing: 0 "Retailer identity retention" warnings in 14
    days of sqs-consumer logs. Capture is null before any insert. This explains
    why all 41 direct-page runs retained nothing.
- Dunnes 100111838 (www product URL): 403 from Cloudflare, `cf-mitigated:
  challenge` and challenge page markers. NOT retrievable through our
  infrastructure. No workaround attempted or proposed. The governor recorded 1
  Dunnes denial, which the normal gateway successes clear.
- CONSEQUENCE: no Dunnes `captured_product` is possible under current evidence
  rules, so 0 Dunnes↔SuperValu pairs can be independently verified, including
  the 93 deterministic and 77 AI-supported candidates (disjoint sets, 170 distinct
  pairs). Options are owner/policy decisions, not engineering workarounds.

FIX (branch fix/supervalu-direct-capture):
- `sources()` now uses a string-aware balanced-brace extraction (parser v3;
  v1/v2 still verify; JSON bodies unchanged). Every evidence check is unchanged.
- Storage guard: pages are about 1.5 MB, so fixing capture would add about
  2.7 GB/day to the immutable table on the daily run. Direct-page evidence is now
  retained only for products flagged `captureEvidence`, set only by
  `supervalu-scrape-trigger?evidence=1`. That requires scope=targeted_validation,
  a q or failure_run filter, and limit ≤ 25. Daily refresh storage is unchanged.
- Live confirmation on the real page is pending deploy plus one evidence run. The
  fix was verified on a fixture reproducing the observed structure.
- Review nits adopted:
  - every `__PRELOADED_STATE__` assignment form is tried, never `===`
  - `evidence` must be 0/1, otherwise 400
  - a route test proves the scheduled run never flags evidence
- ROLLBACK CAVEAT: an image older than this rejects parser-v3 rows on
  re-verification. Keep ledger readers on this or a newer image once evidence
  runs have happened.

NEXT VERIFICATION ROUTE: SuperValu↔Tesco.
- Tesco has 4,415 ledger-qualifying ok/200 supervised pages in 13 days (1,407
  SKUs).
- There are 1,119 Tesco↔SuperValu same-canonical pairs; about 90 have identical
  normalised titles.
- With SuperValu evidence runs, both sides can satisfy the ledger. No Dunnes
  involvement.

## 17 November 2026 — Comparison safety: unverified canonical associations are no longer treated as the same product (PR, NOT deployed)

Customer-facing change, pending review. Not merged or deployed.

- ONE RULE (`src/lib/comparison-policy.ts`):
  - `classifyOfferGroup` (pair-review ledger) now also marks an unreviewed pair
    Different product when stated facts contradict:
    - two unambiguous packs differ (single unit or explicit N x M; "6 Pack (270 g)" is ambiguous and ignored)
    - an identity/variant conflict
    - retailer own-label on either side
  - `compareBasket` is the only source of cross-store totals and cheapest claims.
    A cheapest store needs ≥ 2 complete baskets in which every line is an approved
    Exact match among those stores. Otherwise stores are listed by coverage, never
    by price, and totals are indicative.
  - Labels: Exact match / Similar product / Unverified / Different product or pack.
  - A verified cheapest claim needs EVERY pair among the compared stores to be
    an approved exact match (`allPairsExact`); exactness is not transitive
    through the Tesco anchor. Per-offer labels: the largest pairwise-exact set
    is Exact match, every other reviewed offer is Similar product.
- Paths fixed:
  - Lightweight-agent `compare_shop_stores`: per-line retailer title, price, unit
    price and label; `cheapest_verified_store` only when verified; the tool
    description forbids other cheapest claims.
  - `present_household_shop` / `groundHouseholdShop`: per-offer
    `comparison_status` and `unit_price`. `single_retailer` only for a verified
    cheapest basket, else the new `indicative_single_retailer`. Different-product
    lines are listed and excluded from store totals.
  - `generateList`: store totals and `recommended_store` only for verified
    baskets. Items carry `price_comparison`, and the list card shows each
    retailer's title and unit price with an indicative or different-products note.
  - `/api/plan/reprice`: current prices only. Missing items are never filled with
    historical paid prices. No cheapest store or saving without a verified basket.
  - `/api/plan/refresh` and price-change notices: the same store and same items
    only. No "promotion at a different store" count.
  - Persisted `store_totals` (saved lists, share pages, `/api/lists`, agent
    context, the public products API): `sanitizeStoreTotals` shows only totals
    marked `verified_exact`. Legacy totals are hidden, not migrated.
  - Product-page JSON-LD: no cross-store AggregateOffer unless verified. The page
    shows labels and unit prices.
  - Weekly-shop: a separate `verifiedExactTotal` (excludes Similar products).
  - Agent catalogue lookups label each store's offer and state that `best_price`
    is the lowest price, not proof of the same product.
- Effect today: the ledger has 0 approved edges, so NO cross-store cheapest claim
  appears anywhere. Individual retailer prices and indicative totals remain visible.
- Review fixes (semantic review 2026-11-17):
  - Own-label detection limited to Dunnes/SuperValu/Tesco/Simply Better/
    Signature Tastes (Aldi/Lidl/Deluxe/Specially Selected removed: brand false
    positives). `readPack` reads trailing "125g x 4"; `unambiguousPack` makes
    unit price null for ambiguous "8 Pack 454g". "2 x 150g" ≠ "300g" (policy).
  - An APPROVED exact review is vetoed only by a deterministic difference, not by
    an unparseable pack.
  - `getCurrentPairReviews`: reviews ≤ 14 days (SQL filter), 60 s cache.
  - `/api/lists` POST and `/api/share` persist `store_totals: []`: client totals
    are forgeable, so a client `verified_exact` flag is never trusted.
    `save-from-planner` passes pair reviews to `compareBasket`.
  - Eve (`agent/`) DID change: `compare_shop_stores` reads exact/fresh offers
    (paged) with retailer titles and offer ids, but has no pair reviews, so it is
    always indicative. `loadCurrentShop` and session context pass only
    sanitized totals; `recommended_store` is withheld unless verified. Eve write
    tools still return per-store SPEND breakdowns of the shopper's own
    selections (not cross-store comparisons).
  - `compare.ts`: `retailer_product_name` null when unknown (no canonical
    fallback). HouseholdShopCard verified headline needs a `verified_exact` row.
  - Watchdog email "Best split for maximum savings" → "Price drops by store"
    (same-store drops only); suggestion detail "Currently from" → "Listed at";
    deals/automations copy no longer promises "cheapest". SmartRefreshCard
    shows a saving only with a complete total.
  - `fetchCurrentExactOffers` (`src/lib/shopping/current-offers.ts`): one
    paged exact/fresh latest_prices reader for `/api/plan/refresh`,
    `/api/plan/reprice` and `queryPriceChanges` (watchdog, weekly notice).
  - Saved verified totals expire with the 14-day review horizon
    (`sanitizeStoreTotals(totals, computedAt)`; unknown time fails closed).
    `/api/share` also downgrades client-claimed `verified_exact` item labels.
  - HouseholdShopCard lists every other retailer's offer per line (price,
    retailer title, unit price, label).
- Flagged to owner (NOT changed): hardcoded price claims in `src/lib/blog.ts`;
  `/api/plan/weekly` persists a client `store_assignment`; `/api/plan/reprice`
  still includes Aldi (no own-label prefix rule for Aldi ranges);
  `TestimonialsSection.tsx` quotes ("€2 cheaper at Dunnes", "from the
  cheapest stores") are attributed testimonials, left for the owner.
- Known limits: saved-total expiry runs from save time, not evidence time (a
  total saved on a review's day 13 stays visible ~14 more days).
  `/api/plan/refresh` returns 500 (uncached) if current prices cannot be read;
  price-change notices log and send nothing.
- NOT changed:
  - The unused `src/components/ProductPrices.tsx`.
- Tests: `comparison-safety.test.ts` and `comparison-safety-paths.test.ts`
  (Flahavan's/Lifeforce, incomplete baskets, different packs, own-label, verified
  cheapest), plus updated household-shop, product-catalogue and sanitize tests.

## 15 November 2026 15:20Z — Apify limit raised; renewals restored; barcode provenance enforced; enrichment proposal

- Owner raised the Apify account limit to $80 (used $19.05). Renewal on rev16
  with the scheduled config: 186 requested / 179 accepted (receipt-backed), 7
  held; charged to tesco-renewal-2026-11 ($0.34 final of $20). Fresh total 369
  before and after (renewals preserve; 0 expiring within 48h).
- PR #409 (owner review of #407; migration 20261115120000 STILL UNAPPLIED):
  * Finding: 306/313 canonical EANs equal the Tesco mapping's own GTIN; 0 equal
    a peer GTIN; no Dunnes/SuperValu offer stores a GTIN. Canonical EANs are
    Tesco-sourced; re-seeing one in Tesco's catalogue is the same evidence twice.
  * product_barcode_provenance (written only from Dunnes/SuperValu offers via
    record_product_barcode_provenance); links require it (barcode_not_independent
    otherwise). Consequence: 0 links can be created today.
  * Live gate: canonical EAN counts only with provenance (canonicalEanIndependent).
    12 of 369 fresh prices passed the strong gate only via the Tesco-sourced EAN;
    they keep renewing through 30-day AI-verified reuse and need independent
    corroboration after that. All 22 first-price approvals pass without it.
  * Revalidation triggers reopen links on canonical product, any retailer offer,
    linked-SKU ownership or provenance change (same SKU/barcode or not); the
    collector also reopens on mapping-snapshot drift.
  * Read-only enrichment proposal for the 60 blocked repairs:
    docs/proposals/tesco-canonical-enrichment-20261115.md — substantiated 3
    (Schwartz Ground Black Pepper 33g; Lifeforce Muesli 750g; Maille Dijon
    Mustard 215g), needs_split 38, contradicted 4, insufficient 15. Muesli and
    Dijon repairs are fully unblocked by enrichment; Black Pepper still needs a
    prior receipt.
- rev17 (4db5a9b-prod) registered; daily renewal (applied 0/1/0) and the
  2026-11-16 00:30Z first-price job (22 approvals, expire ~2026-11-18 00:18Z)
  now run rev17.
- Spend (final): growth $6.20 (+$0.01 reserved) of $10; renewal 2026-11 $0.34
  of $20; catalogue $12.74 of $50.

## 15 November 2026 11:30Z — Apify ACCOUNT limit reached; renewal ledger fixed; verified links built (migration 20261115120000 unapplied)

ROOT CAUSE of the 03:40 renewal failure (CloudWatch + Apify API): the Apify
account is STARTER with maxMonthlyUsageUsd = $19; usage for the cycle
2026-11-08..2026-12-07 is $19.0003, so Apify refuses every new run (surfaced as
network_error; provider run count unchanged). Our ledger ceilings ($10 growth +
$20/month renewal + $50 catalogue) exceed the account limit; the catalogue runs
($12.74) used the headroom. OWNER ACTION: raise the Apify monthly usage limit
(Billing -> Limits) to >= $80 or upgrade the plan. Until then NO Apify work runs.

FIXES (PR #407, image e1b09ba-prod, task-def rev16):
- Account-headroom preflight in the collector and catalogue acquisition: stop
  BEFORE reserving, recording a page (24h URL exclusion) or starting a run;
  provider start errors are logged. Proven in prod: rev16 renewal with the
  scheduled config logged budget_campaign tesco-renewal-2026-11 cap $20 and
  stopped with provider_usage_limit (exit 3), no page, no reservation.
- rev16 drops the APIFY_CAMPAIGN / APIFY_BUDGET_USD task-def overrides that
  sent renewals to the growth ledger. Daily schedule pinned to :16 (applied:
  0 add, 1 change). The 16 Nov 00:30Z first-price one-off now targets :16.
- Released the 03:40 run's orphan $0.002 growth reservation (no provider run).
- Migration 20261115120000 (NOT applied): tesco_verified_links +
  apify_record_verified_link / apify_reopen_verified_link (same SKU only; GTIN =
  canonical EAN or a Dunnes/SuperValu peer GTIN; settled catalogue-ledger run;
  <= 14 days; shared SKUs refused; service_role SELECT only). Collector and
  approval use a link's barcode ONLY while the live page has the same SKU+GTIN,
  else the link is reopened. Gate-gap-only, AI, two-peer and approval rules kept.

QUEUES:
- First-price approvals: 22 live, 0 consumed, expire ~2026-11-18 00:18Z
  (21 via the reviewed gap route). 1 overlaps the same-SKU barcode matches.
- Same-SKU barcode matches 54: 24 eligible for links (dry run), 30 held for
  brand contradictions (canonical brand e.g. Schwartz vs Tesco own-label item
  carrying the canonical EAN -> canonical EANs are not always independent).
- Replacement-SKU matches 60: 0 pass the repair guard preconditions
  (scripts/data/tesco-repair-batch-candidates-20261115.json): pack_not_confirmed
  53, brand_not_confirmed 46, not_proven 34, attempt_within_24h 19,
  current_sku_shared 10, own_label 9. Nearest 5 need canonical pack enrichment
  (Lifeforce Muesli 750g, Hellmann's Real Squeezy 580ml, Maille Dijon 215g) or a
  receipt (Green Giant Sweetcorn 340g). No bridge handoff is eligible yet.

SPEND (ledger, final charges): growth $6.21 of $10; renewal 2026-11 $0 of $20;
catalogue $12.74 of $50 (Food Cupboard 5,879 items $10.52; Fresh Food 1,236
items $2.21). Apify account: $19.0003 of $19.

## 15 November 2026 00:30Z — Budgets split; first-price cohort approved; catalogue tranche 1 measured

Owner: post-#400 migration confirmed live (Supabase receipt 20261114214015).
Approved ceilings: renewals $20/month (ledger campaign tesco-renewal-YYYY-MM,
PR #405, schedule pinned to rev15 a11e58b-prod, applied); catalogue $50 one-off
(tesco-catalogue-20261115); growth stays on tesco-apify-20261108 ($10;
$6.21 committed, $3.79 left). Catalogue runs reserve first, cap the provider
run at the reservation and settle ONLY to Apify's final charge.

FIRST-PRICE COHORT: evidence-only 226 requested / 225 usable (no prices).
Approval job (00:15Z, AI on ECS): 225 assessed, 22 single-use approvals
recorded (72h TTL), 196 deterministic holds (generic canonical records), 4 AI
uncertain, 3 AI rejected. First-price collection scheduled 2026-11-16 00:30Z.

CATALOGUE TRANCHE 1 (Food Cupboard, in progress; 5,500 items at $9.85 when
measured; raw JSONL in private store ~/smie-private/tesco-catalogue, not in repo).
Matcher (src/lib/tesco-catalogue-match.ts) over 1,415 comparable unpriced
canonical products: barcode_exact 41 confirms current mapping, 39 replacement
(guarded repair), 7 shared; peer_candidate (needs AI) 14 confirms, 2
replacement, 11 shared; ambiguous 22; barcode_conflict 7 (held). Yield is
saturating: only 241 of the 1,415 carry any barcode.

NOT YET BUILT: catalogue/verified-link tables (migration), link-aware acceptance
in the collector (barcode-verified identity + AI), the shared/ambiguous queue,
and loading catalogue prices as a refresh path.

## 14 November 2026 (evening) — Migration live; daily renewal scheduled; first-price cohort in flight; catalogue costed

MIGRATION 20261113090000 is APPLIED (verified by safe probes: approvals table
200 with evidence_provider_id; apify_record_first_price_approval validates;
service_role DELETE on provider evidence / approvals / pages now 403). NOT
verifiable with service_role: which revision of the receipt trigger was applied.
PR #400 (owner) fixed a real defect in mine (it parsed every run's error_summary
as JSON, which would 22P02 Dunnes/SuperValu finalisation with plain-text
summaries). OWNER TO CONFIRM the applied file is the post-#400 version; the
05:10/05:20 Dunnes/SuperValu runs on 15 Nov are the first live check.

1. COVERAGE PROTECTION
- Renewals 14 Nov 22:0x: 26 requested / 26 accepted (rev13).
- Daily schedule smie-prod-tesco-renewal-daily ENABLED, cron(40 3 * * ? *) UTC,
  pinned smie-prod-tesco-apify-collect:14 (image 859c76e-prod), 2 scheduler
  retries. Due after 4 days, expires after 7: retried on days 5, 6, 7.
- 7-day tracking: collector logs coverage_snapshot (freshTotal, expiring24h,
  expiring48h) at start/end -> CloudWatch Supermarket/Tesco TescoFreshTotal,
  TescoExpiring24h, TescoRenewalsAccepted; alarm smie-prod-tesco-renewal-missed.
- BUDGET WARNING: at ~$0.0018/product, renewing ~370 every 4 days costs
  ~$0.17/day (more as coverage grows). The $10 campaign cap ($4.15 left) runs
  out in weeks; then reserve_budget raises budget_exhausted and renewals stop.

2. GROWTH POOLS
- Evidence-only run (rev13, 22:20Z): queue B priority, then all unproven,
  never-observed, both-peer mappings. Writes no prices.
- One-off schedules (auto-delete): approve (AI, APPROVAL_APPLY=1, limit 300)
  at 2026-11-15T00:15Z; first-price expansion (APIFY_ALLOW_FIRST_PRICE=1) at
  2026-11-16T00:30Z (>= 24h after the last evidence fetch; clear of 03:40).
- Bulk retained review (scripts/tesco-retained-review.ts, read-only): 1,410
  one-to-one mappings without a fresh price; 1,170 with a usable retained page.
  proven: 41 exact_match, 63 catalogue_gap, 182 genuine_mismatch, 547
  needs_evidence. no receipt: 5 catalogue_gap, 121 genuine_mismatch, 211
  needs_evidence. Dominant blocker: GENERIC canonical records ("Conditioner
  400ml", "Strawberries", "Lemonade 2L") whose Dunnes/SuperValu "peers" are
  different products — the gates are right to hold them. Real matches fail on
  brand spelling or a pack-less canonical (Muller Rice 180g, Marmite 250g).
  Median no-receipt page age 45 days.
- Policy (PR #403): a first price may use the reviewed canonical-gap route
  ONLY with both peers independently matching + AI verified_exact. Canonical
  records are not modified.

3. REUSABLE CATALOGUE (costed, NOT started)
- parsebird/tesco-scraper lists tesco.ie departments/aisles/shelves with
  gtin, tpnb, brand, pack, price, department/aisle/shelf (20-product probe:
  20/20 with GTIN; confirmed charge $0.0359 incl. actor start; reserved and
  settled in the campaign ledger, correcting my early settle of $0.00005).
- Price $1.39-1.99 per 1,000 products: a full Irish grocery catalogue
  (~20k+) ~ $30-45 one-off, plus refreshes. Exceeds the $10 cap.
- Of 1,415 canonical products priced at Dunnes/SuperValu with no fresh Tesco
  price, only 241 carry any barcode. A barcode index verifies <= ~241 links;
  the rest need brand/variant/pack matching under the two-peer rule + AI.
- Needs: a catalogue budget decision, a catalogue table + verified-link
  table (migration), and bridge-guarded mapping updates for wrong-SKU fixes.

## 14 November 2026 — Scope the pending Apify receipt trigger to Apify runs

The unapplied first-price migration's receipt trigger cast every collector's
error summary to JSON before checking its run ID. A partially published Dunnes
or SuperValu queue can set a plain-text summary while published jobs are still
eligible to finalise. The cast then failed with PostgreSQL 22P02.

The trigger now returns for non-Apify runs before parsing the summary. The
Apify-only evidence and finalisation guards still apply. The local migration
validator reproduces the queued Dunnes case and passes with the correction.
Migration 20261113090000 remains unapplied.

## 14 November 2026 (rev 2) — Two review gaps closed before the migration is applied

1. TWO INDEPENDENT PEERS (owner-approved policy). The general identity helper
   could accept a first price on ONE matching peer even with two fresh peer
   records. New firstPricePeerReasons / firstPriceCorroboration: exactly one
   Dunnes and one SuperValu peer, EACH must positively match brand (structured
   or title), variant, stated pack total and count, title, and any stated
   barcode. Enforced in independentExactIdentity for unproven mappings, in
   approval preparation (holds before the AI is called) and in the collector.
   The AI verified_exact verdict is still required on top. Proven path unchanged.
   Tests: each of 7 conflicts on each store's peer holds (14 cases); same-store
   duplicates are not two peers; removing the new check fails all 14.
2. SHARED PRICE WRITER. service_role could call finalize_store_scrape_product /
   finalize_tesco_scrape_product_pepesto with an Apify run id, bypassing the
   evidence-only and approval guards. Migration adds a BEFORE INSERT trigger on
   scrape_product_receipts (the shared writers insert the receipt first, in the
   same transaction as the price): an Apify evidence run can never record a
   receipt; any other Apify run only from inside apify_finalise_tesco_page for
   the mapping being finalised (transaction-local marker). Non-Apify collector
   runs are untouched. Validator: 100 assertions; removing the trigger fails 7.
   E2E test covers the shared writer against the real migrations.
Full suite 1225 pass. Migration still NOT applied; the owner review comes next.

## 14 November 2026 — First-price path made workable + evidence-only acquisition + recovery queue (migration 20261113090000 still NOT applied)

FINDINGS (verified):
- INHERITED PRIVILEGES (production, non-destructive probe): service_role got 204
  on DELETE (filter matching no row) for tesco_apify_provider_evidence, pages,
  identity verifications, budget reservations, receipts and price_observations.
  provider_evidence was only ever granted select,insert explicitly, so Supabase
  default privileges (ALL to service_role on new public tables) are in force.
  The new approvals table would have inherited ALL too, letting service_role
  insert or reset approvals directly.
- APPROVAL PREPARATION WAS UNWORKABLE: the combined AI verdict requires
  independentExactIdentity, which hard-required `proven`. The PR #396 approval
  code passed proven=true for no-receipt mappings (so its tests passed); with
  the truth (proven=false) nothing could ever be approved. Also: it excluded
  freshly acquired evidence via the 24h request window, accepted legacy
  non-Apify pages, and admitted proven mappings as candidates.
- The no-receipt cohort has almost no usable evidence: of 120 queue pages only
  19 are Apify pages bound to the same mapping; the rest are legacy pages up to
  46 days old. Evidence must be acquired fresh.

MIGRATION 20261113090000 (edited in place; unapplied) now also:
- re-grants exactly the intended privileges: approvals and provider evidence
  SELECT-only for service_role; pages/verifications/reservations keep their
  explicit select,insert,update (legacy direct collector) but lose inherited
  DELETE/TRUNCATE/REFERENCES/TRIGGER. price_observations / receipts unchanged
  (other retailer collectors write them) — stated trust boundary.
- binds approvals to the IMMUTABLE provider-evidence row (evidence_provider_id)
  and pins the assessed product (evidence_product); finalise rechecks both the
  provider row and the page digest. Legacy (non-Apify) pages are refused.
- adds an EVIDENCE-ONLY run mode (begin/reserve accept 'evidence'; an evidence
  run reserves only evidence requests and finalise refuses any price write in
  it). Purposes: first_price (unproven, resolved, own URL), repair_target
  (unowned canonical target URL), repair_activation (a staged repair, url_status
  failed). 24h/pending exclusion, pacing, lease, owner, snapshot all preserved.
- adds tesco_internal.completed_apify_evidence_source (postgres bridge only);
  repair activation accepts it alongside the supervised source. The hold-reentry
  completed_evidence_source is unchanged.
- default approval TTL 72h (the 24h request window means the first-price fetch
  can only happen >= 24h after evidence acquisition).

IDENTITY POLICY CHANGE (explicit, for owner awareness): independentExactIdentity
accepts `firstPriceOnboarding` in place of `proven` ONLY with BOTH distinct
fresh peers (the proven path accepts <= 2). All other checks unchanged; the AI
verified_exact verdict is still required; the canonical-gap recovery route is
closed to first prices. This is what lets the approved receipt substitute work.

CODE: collector 'evidence' mode (no AI, no staging, no finalise); RPC args are
omitted when there is no approval so the new image also works against the
8-arg reserve / 10-arg finalise deployed today; recovery queue
scripts/data/tesco-recovery-queue-20261113.json orders work (expansion: queue A
same-SKU first; evidence: queue B same-SKU, both-peer first; repair evidence:
queue C); APIFY_MODE=approve runs approval preparation on ECS (Bedrock role).

TESTS: migration validator 91 assertions, incl. simulated Supabase default
privileges with a mutation check (removing the service_role revokes fails 11
assertions). END-TO-END (src/lib/tesco-first-price-e2e.test.ts): the production
collector + approval code against PGlite with the REAL migrations and finaliser:
evidence-only acquisition -> AI approval -> 24h window held -> first price +
receipt + approval consumed; AI uncertain -> nothing; live identity drift ->
hold, approval unconsumed; evidence run cannot finalise. Full suite 1207 pass.

RECOVERY QUEUE (13 Nov, 122 entries) live status:
- A prior receipt 28: 19 same-SKU (ordinary expansion; 8 fetched by the running
  rev10 expansion and held by identity guards, 11 still eligible), 9 differing.
- B no receipt 92: 71 same-SKU (55 with both fresh peers -> evidence path after
  the migration), 21 differing (the repair guard requires a prior receipt:
  reported, not actionable).
- C public catalogue leads 2 (Pedigree 253050178->305429764, Andrex
  316313515->309762431): proven, branded, unowned targets, no retained page ->
  repair-target evidence first.
- Repair stage manifest for the supervised bridge (dry-run first):
  scripts/data/tesco-repair-stage-manifest-20261113.jsonl (8 rows; own-label
  Fresh Whole Milk excluded — the guard refuses own-label). Cream Cheese,
  Mayonnaise and Laundry Capsules had their current URL fetched within 24h, so
  staging them waits for the guard's 24h window.

REV10 COLLECTION (in parallel, final): renewal 65 requested / 43 accepted, then
a later renewal pass 1 eligible / 1 accepted; expansion 20 batches, 500
requested / 1 accepted. Live fresh Tesco total 380 (was 390 on 13 Nov, 386
before the expansion run): expiries are outpacing additions. Provider spend
$5.72 of the $10 cap. Re-requesting the identity-held proven cohort yields
~0.2%; no further ordinary expansion pass was started.

IMAGE: 4bb1792-prod (main after PR #397) registered as task-def
smie-prod-tesco-apify-collect:12 (rev11 = superseded 6a101f9 image). Not yet
run. rev12 is compatible with today's RPCs for renewal/expansion; 'evidence'
and 'approve' modes need the migration.

OWNER SEQUENCE once the migration is applied (verify first: approvals table and
apify_record_first_price_approval no longer 404):
1. rev12 APIFY_MODE=evidence (queue B both-peer first + the 2 catalogue leads).
2. rev12 APIFY_MODE=approve (dry run), then APPROVAL_APPLY=1.
3. >= 24h after step 1: rev12 APIFY_MODE=expansion APIFY_ALLOW_FIRST_PRICE=1.
4. Supervised bridge: scripts/tesco-repair-mapping.ts --stage
   scripts/data/tesco-repair-stage-manifest-20261113.jsonl --dry-run, then
   --confirm-repair; activation needs an evidence-only source fetched AFTER
   staging (step 1 again, purpose repair_activation).

## 13 November 2026 (rev) — First-price path REDESIGNED: single-use, evidence-bound approvals (supersedes the p_allow_first_price boolean; migration still NOT applied)

The boolean flag described in the section below was too weak (any service_role
caller could set it), so migration 20261113090000 was EDITED IN PLACE before it
was ever applied (a new superseding migration would have left a window where the
weak version could be applied). Prod still returns 404 for the new RPCs.

DESIGN. An unproven (no success receipt) expansion mapping can reserve and
finalise ONLY with a row in tesco_first_price_approvals that is:
- bound to the exact mapping (store_product_id + apify_mapping_snapshot),
- bound to retained Tesco evidence (tesco_direct_collection_pages id + body
  sha256; ok page for the canonical URL, exactly one product with the mapped
  SKU, <= 14 days old),
- bound to an independent AI verified_exact assessment (model, reason >= 30
  chars, rule_version, same mapping_id / page id / sha256 / identity fingerprint),
- single-use: consumed INSIDE apify_finalise_tesco_page in the same transaction
  as finalize_store_scrape_product (price + first receipt), only when the write
  happened; any failure raises and rolls everything back.
RPCs: apify_record_first_price_approval (validates every binding before the row
exists), apify_reserve_tesco_request(..., p_approval_id) (requires a live
approval whose snapshot equals the current snapshot; does not consume),
apify_finalise_tesco_page(..., p_approval_id, p_live_identity_fingerprint)
(rechecks snapshot, live fingerprint == approved fingerprint, evidence still
matches; consumes). Renewal never accepts an approval. Exception name
mapping_not_resolved_or_unproven preserved for no-approval / renewal.

TRUST BOUNDARY: the DB checks the supplied live fingerprint equals the approved
one but cannot recompute it from the page (collector is service_role only, as
for every Apify RPC). The collector additionally holds client-side on any drift
and still runs the deterministic gate + a fresh AI verdict on the LIVE page.

RISK TO FLAG: evidence_page_id uses ON DELETE RESTRICT so retained evidence
cannot be deleted while an approval references it. Any run-retention job that
deletes tesco_direct_collection_pages must skip referenced pages.

TESTS (scripts/validate-apify-migration.mjs, PGlite, real finaliser): missing
approval (reserve + finalise), changed mapping (reserve + finalise), mismatched
evidence (sha, wrong mapping's page, stale page, tampered retained page), live
identity mismatch (approval stays unconsumed, nothing written), invalid AI
assessments (not verified_exact, thin reason, binding mismatch), cross-mapping
reuse, renewal refusal, success (one price + one receipt + consumed_at/run id),
and attempted reuse of a consumed approval at reserve and finalise.
Collector: 48 tests (approval id passed to reserve + finalise, live fingerprint
drift holds, DB refusal holds only that item, no approval = nothing selected).
Approval preparation: src/lib/tesco-first-price-approval.ts (+5 tests) and
scripts/tesco-record-first-price-approvals.ts (dry run unless APPROVAL_APPLY=1).

OWNER STEPS after applying the migration: verify the new 9-arg reserve and
12-arg finalise RPCs no longer return 404; then run the approval script
(APPROVAL_APPLY=1), then expansion with APIFY_ALLOW_FIRST_PRICE=1. Needs a new
image (rev11) because the collector code changed.

## 13 November 2026 — Target 600 fresh Tesco prices: first-price expansion path built (PR #394, main 731d16e); the growth lever is BLOCKED on a DB migration

GOAL: reach 600 fresh trusted Tesco prices (live total after expiries). Current
fresh total: 390 → gap 210.

FEASIBILITY ASSESSMENT (measured against live DB):
- Renewal-due one-to-one now: 24 (coverage-PRESERVING, not growth).
- Missing-price one-to-one mappings: 1,389. Of these 935 have BOTH peers fresh —
  532 WITH a prior success receipt, 403 WITHOUT. 211 have any barcode.
- The single biggest growth lever is the 403 both-peer mappings with NO prior
  receipt: the collector selector AND apify_reserve_tesco_request both
  hard-require a success receipt (mapping_not_resolved_or_unproven), so these
  403 cannot even reserve today.

BUILT (PR #394, merged, main 731d16e): a narrow, evidence-bound FIRST-PRICE path.
- Migration supabase/migrations/20261113090000_tesco_apify_first_price_expansion.sql
  supersedes apify_reserve_tesco_request with a trailing p_allow_first_price
  boolean (default false). It waives ONLY the prior-receipt requirement, and
  ONLY for expansion; renewal NEVER waives proven; all other guards unchanged
  (resolved, canonical URL, snapshot match, not-already-observed, 24h
  pending/recent, pacing, lease/owner); the exception name is preserved.
- Selector admits an unproven mapping ONLY when expansion + never observed +
  BOTH fresh peers; flags firstPrice; reserve passes p_allow_first_price only
  for those. The accept bar is UNCHANGED: deterministic gate + independent AI
  verified_exact + independentExactIdentity with peers before the guarded
  finalise writes the first price + its first receipt (single-use, evidence-bound).
- Opt-in via APIFY_ALLOW_FIRST_PRICE=1 on the collector. 42 collection tests +
  29 migration assertions (incl. refused-without-flag / admitted-with-flag /
  renewal-never-waives) + lint + typecheck pass.

BLOCKER (owner-controlled): the migration is NOT applied in prod — the 9-arg
apify_reserve_tesco_request returns 404. Until it is applied via the ChatGPT DB
connection (service_role cannot run DDL), the first-price path cannot reserve,
so the 403 cohort stays unreachable and 600 is NOT achievable (item 1 alone —
the 532 proven both-peer cohort minus AI/conflict holds, net of expiry — does
not close a 210 gap).

OTHER BLOCKERS still open (reported, not closed):
- Item 2 (keyword/category discovery for NEW SKUs): NOT supported by current
  code (fetch-by-known-URL only; no live tesco.ie identity search). Would need
  new transport + a new identity-matching surface. Mainly needed for the
  genuine-conflict/repair set.
- Mapping repair for the ~188 genuine conflicts: requires the postgres
  supervised SQL bridge (service_role cannot run the current_user=postgres
  re-point) AND a stored correct-SKU candidate we do not have.

NEXT (once the migration is applied): run expansion with APIFY_ALLOW_FIRST_PRICE=1
(both-peer-first ranking already prioritises the strongest), continue renewals
as they fall due, report fresh total + prices restored. SuperValu/Dunnes
UNCHANGED.

## 12 November 2026 (late) — Apify token rotated; collector moved to a Secrets Manager reference; renewals resumed (93 writes) + expansion running (PR #392, main 9fc5659)

TOKEN BLOCKER RESOLVED. Verified the 401 was the credential, not extraction:
the secret had ONE version (AWSCURRENT), JSON `{"smie-prod/apify":"<46-char
apify_a… token>"}`, extracted cleanly — and that exact current value still
returned 401 with Apify body `user-or-token-not-found`. Owner created a
replacement token under the same Apify account and updated the secret.

INFRA (PR #392, main 9fc5659, applied to prod via tofu — 0 add / 1 change / 0
destroy): added `var.extra_execution_secret_arns` (iam.tf/variables.tf) listing
the smie-prod/apify ARN, granting smie-prod-exec secretsmanager:GetSecretValue
on exactly that ARN WITHOUT injecting it into the always-on service containers.
tfvars holds the ARN value (gitignored, applied out-of-band, as for all prod
secret ARNs).

TASK-DEF rev10: APIFY_TOKEN now comes from an ECS SECRETS MANAGER REFERENCE to
the JSON key (arn:…smie-prod/apify-KVkC5Z:smie-prod/apify::), NOT a baked-in
plaintext env. So future token rotations need NO new task-def revision — the
task reads the live secret at launch. (rev9 and earlier embedded the token as
plaintext env and would carry the stale 401 value; superseded.)

AUTH VERIFIED FROM THE ECS TASK (status only, no token logged): a one-off rev10
probe hitting /v2/users/me with the secret-injected APIFY_TOKEN returned
status 200, ok:true, exit 0 — the exact credential the collector task uses.

LIVE ELIGIBILITY at resume: 117 renewal-eligible, 807 expansion-eligible, 0
expiring within 24h, baseline fresh total 372.

RENEWAL RUN (rev10, expiry order, 6 batches): 117 requested, **93 accepted
(all deterministic_plus_ai_peer), 24 held**, exit clean. Receipt-reconciled: 93
renewal success receipts (all finalised). 12 transient AI failures were RETRIED
against the same evidence and recovered (the new retry path working — these
would previously have been one-shot holds). Renewals PRESERVE coverage.

EXPANSION RUN (rev10, both-peer cohort first): in progress at time of writing —
early batches show a mix of canonical_gap_plus_ai_peer recoveries +
deterministic_plus_ai_peer, most candidates holding (expected: the strongest
both-peer cohort was largely consumed by the 10–12 Nov runs; remaining
candidates are lower-evidence). Final numbers to be reconciled when it stops.

COVERAGE (receipt-reconciled): mappings with a trusted price 372 → 376 and
climbing as the expansion run finalises; the 93 renewals refreshed existing
coverage (preservation). Campaign spend well under the $10 cap. No damage at any
point; Apify gate lease released; SuperValu/Dunnes UNCHANGED.

## 12 November 2026 — Expansion peer-ranking + AI transient-retry shipped (PR #390, main a31a8a7); collection BLOCKED by an expired Apify token

CODE (PR #390, merged, image a31a8a7-prod built, task-def rev9 registered):
1. EXPANSION RANKING — selectApifyMappings loads a fresh-peer-store count per
   canonical product (distinct dunnes/supervalu with a priced observation inside
   the 7-day window) across ALL eligible candidates before the limit slice, and
   orders expansion by that count desc (both peers=2 before one before none)
   then id. The both-peer cohort (the owner's 217, incl. the 24 recently-expired
   with both peers) is collected first. Renewal still orders by observed_at asc
   (expiry order), so the 5 prices expiring within 24h are at the front.
2. TRANSIENT AI RETRY — a model/transport THROW (schema miss, timeout, throttle,
   Bedrock 5xx) is retried against the SAME evidence while the run is open (2
   retries, backoff). A clean rejected/uncertain VERDICT is NEVER retried; after
   exhaustion the item HOLDS (ai_error). AI verified_exact requirement + every
   identity safeguard unchanged. 1177 unit tests + 26 migration assertions pass.

LIVE ELIGIBILITY verified against the owner's DB check (exact match): 122
renewal-eligible, 803 expansion-eligible, 5 fresh prices expiring within 24h,
377 current fresh total.

BLOCKER (owner-controlled): the first renewal run on rev9 STOPPED on the first
request with `network_error`; the cause is logged as `Apify runs list -> 401`.
The Apify token in Secrets Manager `smie-prod/apify` is INVALID/EXPIRED/REVOKED
— confirmed directly: GET /v2/users/me and the runs list both return HTTP 401.
No collection (renewal, expansion or recovery) can run until the token is
refreshed. Everything else is READY: PR #390 merged, image a31a8a7-prod built,
task-def smie-prod-tesco-apify-collect rev9 registered (Bedrock role, peers
wired, AI-retry + peer-ranking).

NO DAMAGE from the failed run: 0 prices written; the one mapping held on
network_error; its budget reservation was RETAINED (provider error → charge
unknown; reconciles when the token works); the Apify gate lease was RELEASED
(leased_until null) with a short self-clearing cooldown. Campaign spend still
~$2.5 of $10.

TO RESUME (owner action): refresh the Apify API token and update Secrets Manager
secret `smie-prod/apify` (JSON key `smie-prod/apify`). Then re-run task-def
smie-prod-tesco-apify-collect:9 — renewal first (122, expiry order), then
expansion (both-peer cohort first). Per-batch report: products that gained fresh
coverage (expansion + canonical-gap recoveries), prices renewed (ordinary
renewals), ending fresh total. SuperValu/Dunnes UNCHANGED.

## 10 November 2026 (evening) — Held-mapping RECOVERY cohort shipped: 52 canonical-gap recoveries + 108 renewals + 27 expansion (PR #388, main 0ca2991)

Two concrete fixes (PR #388), both merged and run in production (image
0ca2991-prod, task-def rev8):

1. SELECTOR/RESERVE AGREEMENT (fixes batch churn): the selector only loaded
   attempts <24h, so a pending page OLDER than 24h was invisible to it but still
   rejected by apify_reserve_tesco_request → every batch churned on
   attempt_already_recorded. The selector now also excludes URLs with ANY
   pending page regardless of age, mirroring the RPC (pending rows preserved,
   read-only). VALIDATED: an expansion run went from the prior ~1-accept pattern
   to 24 accepted / 34 requested with ZERO attempt_already_recorded skips (only
   normal 10s pacing). This fix alone lifted trusted coverage 413 → 437 earlier.

2. HELD-MAPPING RECOVERY wired to the guarded workflow: when the deterministic
   gate rejects ONLY on canonical-evidence-gap reasons (measureExactnessFailed /
   "candidate does not establish full exact canonical identity" / inferred
   packExactnessFailed) AND reviewedCanonicalEvidenceGap passes (which requires
   the STRONGER independentExactIdentity with fresh Dunnes/SuperValu peers), the
   item is admitted to the SAME required AI assessment. The AI verified_exact
   verdict is STILL REQUIRED; reuse is never allowed for a recovery item. Method
   canonical_gap_plus_ai_peer (DB-recorded as deterministic_plus_ai WITH model).
   Tests: AI-uncertain holds; a genuine size conflict never reaches the AI;
   no-fresh-peers never reaches the AI. The AI + every genuine identity-conflict
   safeguard (barcode/brand/variant/quantity/multipack) are preserved.

COHORT REPRODUCED + INDEPENDENTLY ASSESSED (read-only, real functions): 58
retained held-EXPANSION records satisfy reviewedCanonicalEvidenceGap (ChatGPT
found 43; difference is the rolling 7-day peer-freshness window). The real
Bedrock assessAndCombine confirmed 35 of 58 as verified_exact offline.

PRODUCTION RECOVERY (renewal run, AI-required, 13 batches, 251 requested): 160
accepted / 90 held / 1 unavailable, exit 0. Accepts by method: **52
canonical_gap_plus_ai_peer (HELD-MAPPING RECOVERIES — coverage GAIN) + 108
deterministic_plus_ai_peer (ordinary renewals — coverage PRESERVATION)**. Every
accept required the AI verdict + peer corroboration. The 52 live recoveries
exceed the 35 offline estimate because more fresh peers were available at run
time. Cumulative campaign spend $2.51 of $10 (1,355 actor runs).

RECEIPT-BACKED ACCOUNTING (reported separately per the standing instruction):
- RENEWALS today: 160 receipt-backed success writes = 108 ordinary (PRESERVE
  coverage: refresh an already-trusted/expiring mapping) + 52 canonical-gap
  RECOVERIES (INCREASE coverage: a previously-HELD mapping gains its first
  trusted price).
- EXPANSION today: 27 receipt-backed writes (INCREASE coverage: never-observed
  mappings gaining a first price).
- NET-NEW trusted products today ≈ 52 recoveries + 27 expansion = ~79.

NET FRESH COVERAGE — HONEST NOTE: the headline "mappings with a fresh (<=7d)
trusted price" reads 387 at this checkpoint, DOWN from 437 earlier today, NOT
because recovery failed but because the 7-day window is ROLLING: a large batch
of prices written ~7 days ago (the 9 Nov acceptance test + early runs) aged OUT
of the window during this run, faster than the ~79 net-new writes replaced
them. Renewals PRESERVE (they refresh mappings already counted, so they don't
raise the headline — they stop it falling further); recoveries + expansion are
the true coverage GAINS. Over the coming days as the renewal writes stay inside
the 7-day window and the old prices stay refreshed, the headline should climb.

QUEUE / NEXT: renewals became eligible after the ~17:20 GMT 24h window elapsed
(210 due → 160 written this run). Remaining: canonical-gap cohort members still
inside today's 24h window recover on subsequent passes; the 23 cohort records
the AI held stay held (correct). STILL TO DO (item 5): verified replacement
URLs for genuinely INCORRECT mappings (barcode/brand/variant conflicts that are
not canonical gaps) — a separate guarded repair step. SuperValu/Dunnes
schedules UNCHANGED.

## 10 November 2026 (PM) — Tesco expansion production run under the AI-required policy; remediation accounting completed (28th write)

Continued production expansion under the restored AI-required policy (image
5621de5-prod, task-def rev7). No code change; operational run + accounting.

REMEDIATION ACCOUNTING COMPLETED (the 28 vs 27 discrepancy resolved): the 28th
affected product is Ballymaloe Red Onion Relish 185g (Tesco SKU 315397543,
mapping d6e52f32-5076-4cff-b756-ab6bb6c94ce3). It was the FIRST bypass-route
finalise; its price (€3.40) was written, then apify_record_identity_verification
threw bad_method and aborted the run BEFORE its verification row was created — so
it has NO verification record (nothing to invalidate; it cannot grant reuse).
Independent re-assessment (real Bedrock assessAndCombine + 2 fresh peers:
SuperValu + Dunnes "Ballymaloe Red Onion Relish 185g") → verified_exact. So:
28 affected = 27 (verification records re-assessed verified_exact, then
invalidated) + 1 (Ballymaloe, no record, price written, now re-assessed
verified_exact). All 28 confirmed; prices retained; no active reuse records.

EXPANSION PRODUCTION (three runs, AI-required policy, continuous, no batch
approvals): requested 136 / 63 / 10; **accepted 1 / 1 / 0 — every accept via
deterministic_plus_ai_peer (AI verified_exact + fresh-peer corroboration)**;
held 134 / 62 / 10. Expansion accept rate is intrinsically low: never-observed
mappings rarely have both the fresh priced peer AND an AI-confirmable identity.
Receipt-backed today: **3 expansion writes (net-new trusted products), 0
renewal writes** (renewal was 24h-excluded all day; earliest retry ~17:20 GMT).
Cumulative campaign spend $1.96 of $10 (1,060 actor runs).

QUEUE STATE — VERIFIED, NOT ASSUMED (per the standing instruction): the
expansion selector still returns ~22 "eligible", but the reserve-skip reasons
were INSPECTED in the logs: 440 apify_reserve_tesco_request:
attempt_already_recorded + 7 pacing_not_elapsed in the last run. i.e. every
remaining selected mapping was ALREADY ATTEMPTED this cycle and is held; they
re-select (observed_at still null) but reserve rejects them as already-recorded.
The genuine expansion work for this 24h cycle is done (231→136→63→10 requested
across runs). This is NOT budget headroom. Renewal: 0 eligible, 252 excluded by
the 24h recent-attempt window (retry after ~17:20 GMT) — recheck then.

COVERAGE (receipt-reconciled): 2,379 resolved Tesco mappings; **413 carry a
trusted price** (all fresh within 7d), up from 411 at the start of this session
(+3 expansion writes, minus aging). RENEWALS preserve coverage; EXPANSION
increases it — today's net coverage gain is the 3 expansion writes. SuperValu/
Dunnes schedules UNCHANGED.

## 10 November 2026 — Tesco peer evidence: restored the REQUIRED AI verdict (PR #385, main 5621de5); peers feed the AI, never bypass it

CORRECTION to PR #382 below. That PR added an `independentExactIdentity`
acceptance branch that accepted new/changed/uncertain identities WITHOUT
`assessAndCombine`, dropping the agreed policy that every new/changed/uncertain
identity needs an evidence-bound AI `verified_exact` verdict. ChatGPT's replay
identified RECOVERY CANDIDATES; it explicitly kept the AI requirement. The
bypass was a policy regression, now reverted.

RESTORED POLICY (src/lib/tesco-apify-collection.ts): acceptance requires either
(a) REUSE — an unchanged mapping with a still-valid prior verification
(verificationReusable), or (b) the deterministic gate passes AND
`assessAndCombine` returns `verified_exact` bound to the live identity
fingerprint. The fresh Dunnes/SuperValu peers are passed INTO `assessAndCombine`
(via assessmentEvidence) to IMPROVE the AI's evidence; they are no longer a
separate accept path and can never bypass or override the AI. Method label
`deterministic_plus_ai_peer` records that peers corroborated an AI-confirmed
identity (recorded in the DB as the allowed `deterministic_plus_ai`, WITH the
model). Tests: the AI is actually invoked; AI reject / uncertain / throw HOLDS
even when a MATCHING BARCODE and fresh peers are present; brand/variant/pack
conflicts remain held. 30 collection + 26 fetch + 26 migration assertions pass.

REMEDIATION OF THE BYPASS WRITES (no blanket rollback; evidence preserved):
- The 28 prices written by the bypass route (27 renewal + 1 expansion) were
  INDEPENDENTLY re-assessed by running the REAL assessAndCombine (Bedrock,
  eu.anthropic.claude-sonnet-4-6) against each one's retained evidence + fresh
  peers: ALL 27 store_products returned `verified_exact` (0 held, 0 errored).
  So the prices are correct and were RETAINED (no rollback).
- The 27 active reusable verification records the bypass created (method
  `deterministic`, NO model) would have granted automatic cheap reuse and
  permanently skipped the AI. All 27 were INVALIDATED (invalidated_at set;
  rows + evidence preserved, NOT deleted), so each mapping goes back through the
  full deterministic + AI path on its next renewal (which the re-assessment
  shows it will pass).

PRODUCTION CONTINUATION (image 5621de5-prod, task-def rev7, AI-required policy):
- Renewal run: selected 0 — `stopped: no_eligible_products`. LOGGED EVIDENCE,
  NOT budget headroom (correcting the prior entry's unsupported claim): a
  live eligibility recount shows 252 renewal-due and 383 expansion-eligible
  mappings EXCLUDED by the 24h recent-attempt guard (704 attempt URLs in the
  last 24h from today's runs). The queue is NOT exhausted; it is on the 24h
  cooldown. The earlier "~8 batches then stops / budget-reservation headroom"
  explanation was WRONG — the real cause is the 24h pending/recent exclusion.
- Expansion run: 20 batches, 152 requested, **1 accepted via
  deterministic_plus_ai_peer (AI verified_exact + peer corroboration), 151
  held**, exit 0. Cumulative campaign spend $1.60 of $10.

ACCOUNTING (receipt-reconciled, split by effect on coverage):
- RENEWALS preserve coverage (refresh an existing/expiring price): 20
  receipt-backed renewal writes across the earlier corrected runs.
- EXPANSION increases coverage (first price for a never-observed mapping): 1
  receipt-backed expansion write earlier + 1 in this run.
- Current receipt-reconciled coverage: 2,379 resolved Tesco mappings; 411
  carry a trusted price (all fresh within 7d); 4,234 success receipts (proven).
  Fresh coverage is roughly flat because renewals dominate (preservation) and
  observations age out of the window at a similar rate to new expansion writes.

FOLLOW-UPS (not blockers): a migration adding `deterministic_plus_ai_peer` to
the tesco_identity_verifications method CHECK would let the precise label be
stored (currently mapped to `deterministic_plus_ai`). Further renewal/expansion
recovery resumes once today's 24h recent-attempt window elapses (then 252
renewal + 383 expansion become eligible again). Catalogue EAN backfill and
retailer-feed GTIN capture remain useful, not prerequisites. SuperValu/Dunnes
schedules UNCHANGED.

## 9 November 2026 — Tesco RECOVERY via fresh peer evidence: the earlier "no recovery possible" conclusion was WRONG (PRs #382, #383; main 90f6ba2) [peer route later REPLACED — see 10 Nov entry above: the independentExactIdentity bypass was removed; peers now feed the required AI verdict]

CORRECTION to the diagnosis entry below. That entry concluded recovery was
blocked by absent independent barcodes. That was WRONG. The real blocker was a
CODE INTEGRATION GAP: the Apify acceptance path hardcoded `peers: []` in
`assessmentEvidence`, starving `independentExactIdentity` of the fresh
Dunnes/SuperValu peer evidence it is explicitly designed to use. The strict
positive gate does NOT require a barcode — `sufficientIndependentSupport`
accepts brand + title + quantity + pack corroboration from one or two fresh
peers. With peers empty it always returns false, so mappings held on
`ai_uncertain` alone even when the real rules would pass.

REPRODUCED (read-only, actual identity functions + original collection reasons,
real fresh peers supplied): ~219 held records pass `independentExactIdentity`
WITH peers that fail WITHOUT peers; the lift set is ~136 renewal + 17 expansion
(matches ChatGPT's independent replay of 123 renewal + 8 expansion, plus 17–21
reviewedCanonicalEvidenceGap). The dominant original reason among them is
`ai_uncertain` (deterministic gate had ALREADY passed at collection time).

FIX (merged, deployed): `attachFreshPeers` loads fresh (priced, <=7d, one per
store, <=2) Dunnes/SuperValu peers by canonical product_id at selection and
threads them through `assessmentEvidence`. New acceptance route
`deterministic_plus_independent_peer`: when the deterministic gate passes AND
`independentExactIdentity(peersSupplied, live)` passes, accept — brand/title/
quantity/pack corroboration, no barcode required, AI agreement NOT required
(the AI was the sole blocker). `independentExactIdentity` STILL enforces every
safeguard; tests prove genuine BRAND, VARIANT, PACK/MEASURE and conflicting-peer
cases remain HELD. A second fix (#383) maps the new route to the DB-allowed
verification method `deterministic` (the DB CHECK permits only deterministic|
deterministic_plus_ai) and makes the verification record best-effort so it can
never abort a run after the price is finalised. 1165 unit tests + 26 migration
assertions pass.

ACTUAL PRODUCTION RECOVERY (receipt-reconciled, image 90f6ba2-prod, task-def
rev6, Bedrock role, peers wired):
- Renewal run: 8 batches, 67 requested, **26 accepted (ALL via
  deterministic_plus_independent_peer), 41 held**, exit 0, 0 verification
  failures. ~20 distinct success receipts.
- Expansion run: 20 batches, 165 requested, **1 accepted, 164 held** (expansion
  targets never-observed mappings, which rarely have fresh priced peers).
- Total NEW trusted products this recovery: ~27 via the peer route that the old
  AI-only path would have held. Cumulative campaign spend $1.32 of $10.

COVERAGE (receipt-reconciled, start → end of this recovery): mappings with a
trusted price 436 → 410 (net down because observations age out of the 7d window
faster than new ones land; the recovery itself ADDED ~27). fresh-not-due-within-
4d 132 → 158 (+26 — the clearest signal of fresh writes). renewal-due 304 → 252.
2,379 resolved / 2,043 distinct SKUs; 1,204 one-to-one eligible; 794 expansion-
eligible. The queue is NOT exhausted — budget-reservation headroom throttles
each task to ~8 batches (some batches select 0 until between-batch
reconciliation frees the reservation); more renewal-due remain for further runs.

FOLLOW-UPS (not blockers): (1) a migration to add
`deterministic_plus_independent_peer` to the tesco_identity_verifications method
CHECK so the precise label is stored (currently recorded as `deterministic`);
(2) the per-batch reservation-headroom throttling that caps a task at ~8 batches
is worth tuning so one task drains more of the queue. Catalogue-wide EAN
backfill and retailer-feed GTIN capture remain valuable but are NOT prerequisites
for peer-corroborated recovery. SuperValu/Dunnes schedules UNCHANGED.

## 9 November 2026 — Tesco mapping-recovery DIAGNOSIS [SUPERSEDED — see correction above]: barcode-absence does NOT prevent recovery; peer corroboration does

Took ownership of mapping recovery. Before writing any recovery code or touching
a mapping, ran a READ-ONLY diagnosis of every held payload this session produced,
driving the EXISTING `discover()` engine (src/lib/tesco-discovery.ts, v3) with
the real retained evidence (parsed product + identity reasons from
tesco_direct_collection_pages, raw provider item, canonical mappings, and
Dunnes/SuperValu peers). New read-only scripts: scripts/tesco-recovery-diagnose.ts,
scripts/tesco-recovery-barcode.ts, scripts/tesco-coverage-report.ts,
scripts/tesco-peer-leverage.ts. All counts reconciled against
scrape_product_receipts + latest_prices, NOT rolling time windows.

HELD-PAYLOAD CLASSIFICATION (219 held mappings with evidence this session):
- 74 `mismatch`, 139 `needs_evidence`, 6 `held` (operational). The dominant
  single reason across holds is `no_candidate_passes_all_identity_checks` (139)
  and `stored_mapping_conflict_not_proof_no_exact_product_exists` (74). 0
  classified `ready` or `repair_required` — i.e. NOTHING is recoverable from
  stored evidence alone, because discovery can only score evidence we already
  collected and we only ever fetched each mapping's OWN current SKU (no
  alternative-SKU candidate evidence exists to re-point to).

THE DECISIVE BARCODE SIGNAL (separates "same product, incomplete canonical"
from "genuinely different product at this SKU"):
- 193/219 holds (88%) have NO independent barcode: canonical products.ean is
  NULL AND there is no Dunnes/SuperValu peer GTIN for that canonical. The
  safeguards have nothing independent to verify against.
- 17 holds barcode-CONFLICT the canonical EAN → genuinely the wrong product at
  that SKU (or a stale canonical EAN). Correct holds.
- 8 holds barcode-MATCH the canonical EAN → same product, held only because the
  canonical name is a bare generic ("Soy Sauce Dark", "Lamb Mince", "Tomatoes
  Vine", "Celery", "Oregano Dried", "Chickpeas 400g") with no brand/measure,
  while the live Tesco title carries full identity. These do NOT qualify for the
  existing `reviewedCanonicalEvidenceGap` recovery: that path requires EVERY
  remaining reason to be in {`candidate does not establish full exact canonical
  identity`, `measureExactnessFailed`} (+ inferred `packExactnessFailed`), but
  these carry `explicit_brand_not_established`, `canonical_pack_or_measure_missing`,
  `peer_identity_requires_review`, `unexplained_identity_terms`. The gate
  correctly refuses: accepting would attach a specific product's price to a
  generic/underspecified canonical.

WHY CROSS-RETAILER EVIDENCE CANNOT LIFT THE GATE RIGHT NOW: across the 1,072
eligible (renewal-due + expansion) mappings, 1,071 HAVE a Dunnes/SuperValu peer
sharing the canonical product, and 923 even have a FRESH peer price — but
peerRowsWithValidGtin = 0. The Dunnes and SuperValu feeds structurally DO NOT
populate GTINs (4,106 peer rows checked, zero valid barcodes). So refreshing
Dunnes/SuperValu supplies fresh PRICES but no BARCODES; it cannot corroborate
Tesco identity. Only 99/1,072 eligible canonicals even have a canonical EAN.

CONCLUSION [WRONG — CORRECTED BY THE ENTRY ABOVE]: this claimed barcode-absence
blocked recovery because the identity safeguards need an independent barcode.
That is FALSE: independentExactIdentity accepts brand/title/quantity/pack
corroboration from fresh Dunnes/SuperValu peers with NO barcode. The error was
measuring the Apify path, which hardcoded peers:[] and so never exercised the
peer-corroboration rules. With peers supplied, ~153 of these held mappings
recover (see the correction entry). The barcode measurements below are accurate
as data-completeness facts but do NOT imply "no recovery possible".

THE REAL BACKLOG (data work, not collection):
1. CANONICAL EAN BACKFILL — populate products.ean. Only 99/1,072 eligible
   canonicals have one. This is the single highest-leverage fix: a canonical EAN
   turns a barcode-match into a clean recovery.
2. RETAILER FEED BARCODES — neither Dunnes nor SuperValu ingestion captures
   GTIN. Capturing it would let fresh peers corroborate Tesco identity cross-
   retailer (the intended lever), lifting a large share of the 923
   fresh-peer-but-no-barcode canonicals.
3. CANONICAL NAME QUALITY — generic canonicals ("Celery", "Lamb Mince") cannot
   be matched to a specific branded live product without a barcode; enriching
   them (brand/measure) is a catalogue task.

RECEIPT-RECONCILED COVERAGE (now): 2,379 resolved Tesco mappings / 2,043
distinct SKUs; 1,509 proven (success receipt); 436 carry a trusted price (all
fresh within 7d); one-to-one eligible universe 1,204; 600 shared-SKU deferred;
304 renewal-due; 768 expansion-eligible; 132 fresh-not-due-within-4d. This
session finalised 13 distinct store_products (success receipts); net fresh
coverage is ~flat because observations also age out of the window. SuperValu/
Dunnes schedules UNCHANGED.

## 9 November 2026 — Tesco Apify: PRODUCTION LAUNCH — renewals run, guarded prices written (main fd1d380, PR #379)

The authorised bulk refresh ran in production on ECS Fargate. All three
migrations were already applied + verified (receipt PR #378, main 8e5217c).

LAUNCH MECHANICS (all owner-authorised; protections unchanged):
- Prod image built via `aws-ecr-deploy-image.yml` from an `ops/*` branch
  (`ops/tesco-apify-prod-launch-20261109`). The `aws-prod` environment has BOTH
  a branch policy (ops/* allowed) AND a required-reviewer gate; the owner
  explicitly authorised approving the aws-prod deployment with the supermarket-ie
  reviewer account for this campaign. Images: `8e5217c-prod` then `fd1d380-prod`.
- Collector runs as a one-off ECS task (task-def family
  `smie-prod-tesco-apify-collect`) on cluster `smie-prod-cluster`, prod
  VPC/subnets/SG, `scripts/tesco-apify-collect.ts`.
- TWO run-config corrections were required and are IMPORTANT for any re-run:
  1. BEDROCK ROLE. The identity-assessment AI (`resolveAgentModel` →
     `eu.anthropic.claude-sonnet-4-6` on Bedrock, eu-west-1) needs
     `bedrock:InvokeModel`. The default worker role `smie-prod-worker-task` has
     ONLY SQS perms → `403 Forbidden`. The collector MUST run under task role
     `smie-prod-task` (its inline `smie-prod-task-bedrock-invoke` grants the
     model + inference profile). No IAM change was made; the correct existing
     role was selected.
  2. APIFY TOKEN. The exec role `smie-prod-exec` is NOT granted the
     `smie-prod/apify` secret (its `smie-prod-secrets-read` allow-list omits it),
     so an ECS `secrets` injection of APIFY_TOKEN fails at task init. For this
     one-off campaign the token is passed as a plaintext container env var
     (fetched via the authorised AWS session); supabase url/key stay as proper
     secret refs. Clean long-term fix (Terraform): add the apify secret ARN to
     `smie-prod-secrets-read` and switch APIFY_TOKEN back to a secret ref.

RESILIENCE FIX (PR #379, main fd1d380): the first run wrote 5 guarded prices
then ABORTED at batch 8 on `No object generated: response did not match schema.`
— a Bedrock reply that failed the `generateObject` Zod parse threw out of
`assessAndCombine` and killed the whole task. Fixed in
`src/lib/tesco-apify-collection.ts`: the per-item `assessAndCombine` call is
wrapped; on any throw the item gets reason `ai_error`, an `ai_error` event is
logged, and the decision stays `hold`. A model/transport failure can NEVER
become an accept and NEVER aborts the campaign. Test added; 26 migration
assertions + 47 unit tests pass; validate CI green.

PRODUCTION RESULTS (renewal, run fd1d380-prod, exit 0):
- 13 batches, 142 requested, **7 accepted (prices written), 135 held**, 0
  unavailable. Plus 1 price from the earlier aborted run = **8 fresh guarded
  Tesco prices written this session** (verified in latest_prices, €0.89–€2.99).
- Real provider spend **$0.45** of the $10 cap (239 actor runs, 1 FAILED). The
  per-batch `spentUsd` shows ~$9.x because it reflects OUTSTANDING reservations
  (perRequestUsd × in-flight), which are reconciled DOWN to actuals between
  batches — this is why some batches selected 0 URLs until reconciliation freed
  headroom. The durable ledger self-corrects; actual spend is tiny.
- HOLD RATE is high by design: the deterministic identity gate rejects most
  mappings the AI calls `verified_exact` — the SAME stale/re-pointed-SKU
  data-quality problem the acceptance test exposed. No wrong price was written.
  These held mappings are candidates for the guarded mapping-recovery path.
- Freshness: accepted via the provider-asserted policy with provenance recorded
  (APIFY_FRESHNESS_LIMITATION — writes permitted WITHOUT independently
  established freshness).

ELIGIBILITY (recomputed live with the FULL collector filters — resolved +
canonical URL + proven success receipt + 1:1 SKU + 24h recent-exclusion):
after the renewal run, **313 renewal-due, 760 expansion-eligible, 131
fresh-not-due**. Universe 1,203 one-to-one eligible of 2,379 resolved (870 not
yet proven; 305 shared-SKU deferred). Objective remains the full 2,052 DISTINCT
SKUs; shared mapping rows are not distinct products and route through guarded
verification + mapping recovery.

EXPANSION RESULT (mode=expansion, exit 0): 20 batches, 213 requested, **1
accepted, 212 held**. Expansion targets never-observed mappings, which are the
most likely stale → near-total hold, correctly. Cumulative campaign provider
spend after renewal + expansion = **$0.84** of $10 (452 actor runs, 1 FAILED).
Session total guarded prices written = **9** (8 renewal + 1 expansion).

REMAINING (live, full filters): 304 renewal-due, 768 expansion-eligible, 132
fresh-not-due. The low accept rate across both modes is the stale/re-pointed-SKU
data-quality problem; the bulk of the 2,052-SKU objective needs the guarded
mapping-recovery path, not just renewal/expansion. No wrong price was written at
any point. SuperValu/Dunnes UNCHANGED. Campaign gate `tesco-apify-20261108`,
ledger campaign `tesco-apify-20261108`. Re-runs: use task-def
`smie-prod-tesco-apify-collect` rev ≥4 (image fd1d380-prod, task role
`smie-prod-task`), override APIFY_MODE as needed.

## 9 November 2026 — Tesco Apify: all three reviewed migrations applied and verified

**The database migration blocker is cleared.** The Supabase connector
confirmations for the fencing and snapshot upgrades were approved, and both
remaining migrations applied successfully. The three source files are the
checksum-verified versions from reviewed commit
`966e86ca4c850579f5d69ea7b817b4a43127a095`.

| Source migration | Applied database version | Applied name |
| --- | --- | --- |
| `20261108200000_tesco_apify_unattended_collection.sql` | `20261109131423` | `tesco_apify_unattended_collection` |
| `20261109090000_tesco_apify_lease_fencing_and_page_binding.sql` | `20261109140036` | `tesco_apify_lease_fencing_and_page_binding` |
| `20261109140000_tesco_apify_snapshot_binding.sql` | `20261109140054` | `tesco_apify_snapshot_binding` |

These source files are applied under the database receipts above. Do not
reapply them merely because the apply-time version numbers differ from their
source filenames.

Post-apply production verification:
- All 13 final `apify_*` functions exist with the expected signatures.
  `apify_begin_tesco_run` returns JSONB; reserve takes the expected snapshot;
  finalise takes the assessed snapshot; reserve/record/finalise/close use the
  lease token. The legacy unfenced record/finalise signatures are absent.
- Service-role execution is granted; anon/authenticated execution is denied
  for all 13 functions. RLS is enabled on all three new tables, and
  anon/authenticated SELECT is denied.
- A rollback-only transaction exercised successor-token fencing, an expired
  worker's refused finalisation and inability to release a successor lease,
  outstanding budget accounting, provider-run linking without releasing a
  reservation, reconciliation and over-budget refusal. It passed and rolled
  back completely; it made no provider request and wrote no product price.
- The 14:04:02 UTC post-rollback check showed no gate lease/token/cooldown,
  zero Apify collection runs, zero provider-evidence rows and zero residual
  verification budget reservations. The gate's disabled-by-default flag was
  preserved; the reviewed service-role RPC claim path is unchanged.

This is a database release receipt, not a claim of collection or image rollout.
Kiro can now verify the final REST RPC schema, build the reviewed production
code through the existing permitted `ops/*` release process, register/run the
ECS collector and execute due renewals then expansion within the authorised
$10 Apify campaign cap. Recompute eligibility at launch, retain unresolved
billing reservations and apply all identity/inference checks.

The recovery objective remains the full 2,052 distinct mapped Tesco SKUs. The
first ordinary renewal/expansion queue is a milestone; the remaining inventory
still requires guarded initial identity verification, mapping repair or
shared-SKU resolution. Provider-reported freshness and its limitation remain
explicit. SuperValu/Dunnes schedules, other retailer credentials and environment
protections were not changed by this apply.

## 9 November 2026 — Tesco Apify migration apply checkpoint: base installed, fencing upgrade awaiting connector confirmation

**Historical checkpoint — superseded by the completed apply above.** The reviewed release is commit
`966e86ca4c850579f5d69ea7b817b4a43127a095` (billing-finality guard from PR #375).
All three supplied SHA-256 checksums matched the pinned files; an independent
local execution passed the 26 migration assertions and five billing-finality
checks before production apply.

Applied through the existing management connection for Supermarket project
`ytyzwiqnobxehdqrnzhx`:

| Source migration | Database receipt | Status |
| --- | --- | --- |
| `20261108200000_tesco_apify_unattended_collection.sql` | `20261109131423` / `tesco_apify_unattended_collection` | Applied |
| `20261109090000_tesco_apify_lease_fencing_and_page_binding.sql` | None | Not applied: connector confirmation expired twice |
| `20261109140000_tesco_apify_snapshot_binding.sql` | None | Not attempted; depends on fencing migration |

The Supabase connector returned `status=expired` / `INVALID_ARGUMENT` for the
fencing migration's required confirmation. This is a connector confirmation
boundary, not a SQL validation failure. Do not route the DDL through a different
endpoint to evade confirmation. Reissue the same checksum-verified migration
when the operator can complete the connector confirmation, then apply the third
file and verify the final signatures, RLS, grants and fencing/budget guards.
Do not reapply the base migration.

Production checkpoint at 13:27:30 UTC: only the base migration is in history;
`apify_begin_tesco_run` still returns UUID (the final release requires JSONB);
no lease-token columns are present yet; the dedicated gate is disabled with no
lease/cooldown; there are zero Apify collection runs and zero provider-evidence
rows. No Tesco prices were collected or written by this apply. SuperValu/Dunnes
operations were not changed.

Full inventory remains the campaign objective: 2,052 distinct mapped Tesco SKUs,
not just the initial ordinary candidate queue. The 12:42 UTC reference was
486 fresh prices, 322 due renewal candidates and 696 expansion-selector
candidates; all live eligibility and identity checks must run again before
collection. The first queue is a milestone, not completion of the full recovery.

## 9 November 2026 — Tesco Apify: billing-finality guard before settling reservations (PR #375, main 80661aa)

Fifth review round closed the last billing gap: a reservation must not be
reconciled off a PRELIMINARY charge. Extracted a pure, testable guard
`confirmedTerminalChargeUsd(run, now=Date.now(), minAgeMs=10_000)` in
`src/lib/tesco-apify-fetch.ts`. It returns a settleable number ONLY when the run
is terminal (SUCCEEDED/FAILED/ABORTED/TIMED-OUT) AND has a valid `finishedAt`
that is at least 10 seconds old AND a non-null, finite, ≥0 `usageTotalUsd`;
otherwise it returns null and the reservation STAYS reserved. This prevents
settling on an immediate completion-time total that is later superseded by a
positive charge.

Wiring: `reconcileOutstandingReservations` in `scripts/tesco-apify-collect.ts`
runs BETWEEN batches (not per-fetch, so it never delays a product fetch), reads
each outstanding reservation's linked run, and only calls
`apify_reconcile_reservation` when `confirmedTerminalChargeUsd` yields a
confirmed figure. Missing/invalid timestamps or costs remain unresolved and are
retried on a later pass. Tests include the required immediate-preliminary-zero →
later-positive sequence (zero at completion is NOT settled; the later positive
charge settles once finishedAt is ≥10s old), plus newer-than-10s, missing/
invalid finishedAt, missing/negative cost, and still-RUNNING cases.

Live eligibility recomputed via REST at this point: 486 fresh trusted Tesco
prices; 323 due for renewal (owner reference figures: 322 renewal / 696
expansion-selector candidates — reference only, not guaranteed successful
prices). Migration still NOT applied in prod (`apify_begin_tesco_run` → 404;
gate `apify-tesco-ie-20261108` absent). AWS SSO session restored (account
611622961299).

64 unit tests + 26 migration assertions pass; tsc + eslint + vitest clean;
validate CI passed; merged PR #375. Apply order unchanged: 20261108200000 →
20261109090000 → 20261109140000. Freshness policy change stays EXPLICIT for
release: WRITES PERMITTED WITHOUT INDEPENDENTLY ESTABLISHED FRESHNESS. aws-prod
branch policy unchanged (ops/* or owner adds main). SuperValu/Dunnes untouched;
sandbox (PR #362) still stopped.

## 9 November 2026 — Tesco Apify: unknown-billing retained + latest-only price view (PR #373, main 301272c)

Fourth review round: two remaining wiring issues closed.
1. UNKNOWN/PROVISIONAL BILLING. createApifyRunClient no longer coerces a missing
   usageTotalUsd to 0 — it is null (UNKNOWN); usageIsTerminal:false marks a
   completion-time total PRELIMINARY. The collector settles the budget
   reservation ONLY on a CONFIRMED TERMINAL charge (provider present + non-null
   runUsageUsd + runUsageIsTerminal); otherwise the full reservation is RETAINED
   and linked to its provider run (apify_link_reservation_run) for a
   between-batch terminal reconciliation (apify_reconcile_reservation +
   reconcileOutstandingReservations in the entry script, which reads the
   finished run's confirmed usage — no per-fetch delay). Provider identity alone
   never establishes billing. Tests: missing usageTotalUsd; preliminary-zero →
   later positive; restart with the reservation outstanding — all assert no
   premature release/zero-settle.
2. LATEST-ONLY PRICE VIEW. The validator latest_prices fixture now exposes ONE
   latest offer per mapping (distinct on store_product_id, newest first) within
   the 7-day window — production semantics. Duplicate-finalise behaviour is
   DEFINED + tested: the 2nd finalise is blocked (observation_changed from the
   fresh write, or receipt idempotency) and writes NO second observation.
   Freshness guards preserved; fixture not weakened.

Live renewal eligibility is recomputed at collection time by selectApifyMappings
(reads latest_prices + 4-day predicate each run); the stale "308 due" figure is
NOT carried forward and MUST be recomputed live before each collection (needs a
fresh AWS SSO session — the read-only recount could not run now as SSO had
expired; this does not block the code).

64 unit tests + 26 migration assertions (real finaliser, latest-only view) pass;
lint+typecheck clean; validate CI passed; merged PR #373. Apply order unchanged:
20261108200000 → 20261109090000 → 20261109140000. Freshness policy change stays
EXPLICIT for release: WRITES PERMITTED WITHOUT INDEPENDENTLY ESTABLISHED
FRESHNESS. aws-prod branch policy unchanged (ops/* or owner adds main).
SuperValu/Dunnes untouched; sandbox (PR #362) still stopped.

## 9 November 2026 — Tesco Apify: snapshot + budget WIRING completed (PR #371, main 3d94daa)

Third review round found the PR #369 fixes were not wired through. Both were
genuine wiring gaps, now closed in the existing implementation.

1. SNAPSHOT (mixed-version object eliminated): selectApifyMappings previously
   left the collector using stale query fields (m.canonical_name/product_id/
   gtin) for assessment while only m.snapshot held the authoritative value. Now
   ALL assessment inputs are reconstructed from the ONE snapshot returned by
   apify_reserve_tesco_request: snapshotIdentity() + snapshotMappingEvidence()
   feed the deterministic gate, the identity fingerprint, assessmentEvidence()
   (AI), and finalise. apify_mapping_snapshot carries the full material identity
   (incl. is_own_brand + same-SKU canonical names); finalise passes NULL
   url/sku/name to finalize_store_scrape_product so it never mutates a bound
   snapshot field (that previously broke receipt-idempotency re-finalise).
2. BUDGET ceiling now reaches the provider: fetchApify(url, maxChargeUsd) threads
   the reserved amount; ApifyRunClient.runProductUrls(urls, maxTotalChargeUsd)
   sends it on the run POST; effective cap = min(per-call, client default). Entry
   client default = perRequestUsd (was a fixed $0.50). Uncertainty: the real
   transport catches provider errors -> network_error with NO provider identity;
   the collector settles ONLY when the actual charge is known, else RETAINS the
   reservation (no estimate booked as settled).

Tests use REAL selector/transport wiring: outgoing maxTotalChargeUsd asserted on
the actual request (per-call + min-clamp); caught-timeout through
createApifyFetchPage (not a direct-throw fake). Validator price view now uses
production 7-day-window semantics with 5-day seeds (due AND visible). 60 unit
tests + 25 migration assertions (real finaliser) pass; lint+typecheck clean;
validate CI passed; merged PR #371.

APPLY ORDER unchanged: 20261108200000 -> 20261109090000 -> 20261109140000.
Freshness policy change stays EXPLICIT for the release decision: WRITES ARE
PERMITTED WITHOUT INDEPENDENTLY ESTABLISHED FRESHNESS (provider gives no
documented cache semantics/age). aws-prod branch policy unchanged (ops/* or
owner adds main). SuperValu/Dunnes unchanged; sandbox (PR #362) still stopped.

## 9 November 2026 — Tesco Apify: snapshot-binding TOCTOU + durable budget fixed (PR #369, main 86b17fc)

Second review round found a mapping TOCTOU (reservation captured the NEW
snapshot while TypeScript assessed the OLD one, so a rice→eggs product_id change
before reservation still finalised) and a budget-enforcement gap. Fixed in
migration `20261109140000_tesco_apify_snapshot_binding.sql` (supersedes
reserve+finalise from 20261109090000). APPLY ORDER NOW: 20261108200000 →
20261109090000 → 20261109140000.

- SNAPSHOT BINDING: apify_reserve_tesco_request now takes p_expected_snapshot
  (what the collector SELECTED+ASSESSED), locks the mapping+canonical rows, and
  REJECTS expected_snapshot_changed; it RETURNS the authoritative snapshot which
  the collector binds assessment+finalise to. apify_finalise_tesco_page locks
  mapping+canonical FOR UPDATE and requires current == page == assessed snapshot
  before the write. The collector reads apify_mapping_snapshot at selection and
  threads the reserve-returned snapshot through to finalise.
- BUDGET: durable reservation ledger tesco_apify_budget_reservations +
  apify_reserve_budget / apify_settle_budget / apify_campaign_committed_usd.
  Each provider launch reserves perRequestUsd first (advisory-locked, cap
  checked against settled actuals + outstanding reservations); the reservation
  is RETAINED while running/uncertain and reconciled to the ACTUAL usageTotalUsd
  on settle; provider-side per-run maxTotalChargeUsd set. Collector settles with
  the run's real usageTotalUsd (now on ApifyProviderIdentity.runUsageUsd); a
  skipped request releases its reservation (settle 0).
- TESTS: scripts/validate-apify-migration.mjs now loads the REAL
  finalize_store_scrape_product + pause_tesco_collection_egress verbatim from
  their migrations (no substitute finaliser). Base tables that predate the
  migration history are shaped from the repo's authoritative fixtures (documented
  limitation in the harness header). 25 assertions incl. the EXACT rice→eggs
  pre-reservation reproduction, mapping-change-mid-collection, the fencing
  regressions (kept), and budget ($9.99 committed / restart / delayed-billing /
  settle-reconcile).
- FRESHNESS (honest): APIFY_FRESHNESS_LIMITATION states EXPLICITLY that writes
  are PERMITTED WITHOUT independently established freshness and this does NOT
  meet the prior hold-unless-independently-fresh requirement (no documented
  provider cache semantics/age exist).

54 unit tests + 25 migration assertions pass; lint + typecheck clean; validate
CI passed; merged PR #369. aws-prod branch-policy mismatch unchanged (allows
only infra/aws-migration + ops/*; prod build must come from an ops/* branch or
owner adds main). SuperValu/Dunnes unchanged; sandbox (PR #362) still stopped.

## 9 November 2026 — Tesco Apify: cross-worker finalise VULN fixed (PR #367, main e1602b7); do not apply the old migration alone

Independent review reproduced a cross-worker price write against the merged
migration: a superseded worker finalised a DIFFERENT mapping on its old
run/owner and cleared the successor's lease. FIXED in a new migration
`20261109090000_tesco_apify_lease_fencing_and_page_binding.sql` that SUPERSEDES
the RPCs in `20261108200000` (neither applied to prod). BOTH migrations must be
applied IN ORDER (108200000 then 109090000).

Fixes:
- FENCING TOKEN on tesco_egress_pool (lease_token + lease_run_id). apify_begin
  now returns {runId, leaseToken} and binds the token to exactly one run;
  reserve/record/finalise/CLOSE all require caller token == gate's current
  token for that run (apify_assert_lease). A superseded worker's token is stale
  so all its calls fail, including close — it cannot write or clear a
  successor's lease.
- PAGE-MAPPING BINDING: reserve records store_product_id + immutable
  mapping_snapshot (new columns on tesco_direct_collection_pages); finalise
  looks the ok page up BY (run_id, store_product_id) — never a caller URL — and
  rechecks the snapshot atomically before the write. URL/mapping mismatch
  refused at reservation.
- LEGACY WRITE PATH REMOVED: apify_record_tesco_page is evidence-only (no
  p_accept); apify_finalise_tesco_page is the ONLY price-write path.
- FRESHNESS: removed the unsupported per-batch 'advance' audit + its cost. The
  provider documents no cache semantics/age, so scraped_at-after-submit is the
  BEST-AVAILABLE PROVIDER-ASSERTED signal (NOT independent proof), surfaced via
  APIFY_FRESHNESS_LIMITATION. Missing/stale/implausible gives hold.
- BUDGET: reconcileCampaignSpendUsd sums ACTUAL usageTotalUsd across ALL actor
  runs (succeeded/failed/timed-out/aborted/audit), re-reconciled before each
  batch; provider-side per-run maxTotalChargeUsd set.

Tested against the REAL finaliser + schema via PGlite (scripts/
validate-apify-migration.mjs): 19 assertions incl. the EXACT reproduction
(superseded worker cannot write/clear the successor lease) + mapping-changed-
mid-collection (snapshot recheck refuses). 51 unit tests; lint + typecheck
clean. validate CI passed; merged PR #367.

PLATFORM GATES (owner-controlled):
1. Apply BOTH migrations in order via the Supabase management connection for
   project ytyzwiqnobxehdqrnzhx. Verify: apify_begin_tesco_run returns jsonb
   {runId,leaseToken} and tesco_egress_pool has lease_token/lease_run_id.
2. aws-prod image build — PRECISE MISMATCH (diagnosed, not bypassed): the
   aws-prod GitHub environment uses custom branch policies allowing ONLY
   `infra/aws-migration` and `ops/*`. A prod aws-ecr-deploy-image.yml dispatch
   from `main` is rejected by that branch allow-list (NOT a reviewer gate).
   Fix: dispatch the prod build from an `ops/*` branch, OR the owner adds `main`
   to the aws-prod custom branch policy. No protection was changed.

SuperValu/Dunnes unchanged; sandbox work (PR #362) still stopped.

## 8 November 2026 — Tesco Apify: five-defect correction merged (PR #365, main aa4fadb); ready for apply+deploy, blocked only by the two platform gates

Independent review found the implementation not yet ready; completed a focused
five-defect correction (PR #365):
1. FRESHNESS — dropped the over-claim that scraped_at>submit proves an upstream
   fetch. It is now a NECESSARY precondition only; freshness is ESTABLISHED per
   batch by a single audit re-run that must ADVANCE scraped_at (live behaviour),
   else the WHOLE batch is HELD. Finalisation is staged until after the audit.
2. IDENTITY + AI — deterministic gate + independent AI assessAndCombine wired
   into the real acceptance path for new/changed/uncertain mappings (AI never
   overrides a deterministic reject; barcode/brand/variant/quantity/multipack
   conflicts reject); unchanged verified mappings use the cheap deterministic
   renewal check.
3. REUSABLE VERIFICATION — readActiveVerification + verificationReusable bind
   reuse to unchanged canonical/mapping/live fingerprint + current rule_version
   + expiry + not-invalidated.
4. ATOMIC GUARDS — new RPC apify_finalise_tesco_page rechecks mode/due/
   observation + a recorded ok page immediately before writing and FENCES the
   lease (expired/non-owner writes nothing, never extends/releases a successor's
   lease). Record and finalise are now separate (freshness audit runs between).
5. BUDGET — durable accounting: spentUsd seeded from recorded provider charges
   (tesco_apify_provider_evidence count × perRequestUsd) so the $10 cap holds
   across invocations; the end-of-batch audit request is reserved in the cap.

Tested against the REAL finaliser + schema via PGlite (scripts/
validate-apify-migration.mjs) with NEGATIVE assertions: wrong gate, pending-URL
exclusion, non-owner reserve/finalise (lease fencing), non-positive price,
receipt idempotency (no double-write), fingerprint-change invalidation. 57 unit
tests + 16 migration assertions pass; lint + typecheck clean.

TWO PLATFORM GATES REMAIN (owner-controlled; confirmed still blocking at main
aa4fadb):
1. Apply migration supabase/migrations/20261108200000_tesco_apify_unattended_
   collection.sql through the Supabase management connection for project
   ytyzwiqnobxehdqrnzhx (service_role cannot run DDL). Now defines 6 RPCs
   (begin/reserve/record/FINALISE/close + record_identity_verification) + gate
   apify-tesco-ie-20261108 + tables tesco_apify_provider_evidence,
   tesco_identity_verifications. Verify applied: POST rpc/apify_finalise_tesco_page
   != 404.
2. Build the prod image for aa4fadb via aws-ecr-deploy-image.yml image_mode=prod
   — rejected by the aws-prod environment protection (branch main not allowed);
   needs the authorised reviewer to approve/run it. Then ECS one-off task-def
   runs scripts/tesco-apify-collect.ts (APIFY_MODE=renewal, APIFY_BATCH_LIMIT=25,
   APIFY_BUDGET_USD=10; freshness enforced by default). After both: run due
   renewals (308 due) then expansion, verify on site, continue batches within
   $10 without approvals between ordinary batches.

SuperValu/Dunnes unchanged. Sandbox task (PR #362) left for separate review.

## 8 November 2026 — Tesco Apify: review + freshness rework merged (PR #363, main cb1e376); production run still blocked ONLY by two platform gates

Reviewed the merged Apify migration/collector/identity changes and fixed the
defects before any apply/deploy:
- FRESHNESS (owner rule): advancing timestamps/billing alone must not qualify a
  price. Replaced the "scraped_at in a window" check with an ACTIVE per-request
  proof — scraped_at must be strictly AFTER our request-submit instant (a
  cached/replayed item carries an earlier stamp → HELD), not implausibly future,
  present; billing is audit-only; fail-closed by default; belt-and-braces guard
  in the collector so finalise needs verified freshness even if the transport is
  relaxed.
- MIGRATION: removed a fragile max(observed_at) source post-patch (racy, no
  run_id); provider provenance lives in tesco_apify_provider_evidence. Safe edit
  — migration never applied (RPCs/gate still 404 in prod).
- Added scripts/validate-apify-migration.mjs (PGlite) — begin/reserve/record/
  finalise/close pass end-to-end: price written, provider evidence + identity
  verification stored, run closes success. 45 unit tests + lint + typecheck pass.

INDEPENDENT WORK COMPLETE; the production run is blocked ONLY by two platform
gates that require the owner (confirmed still blocking as of main cb1e376):
1. MIGRATION NOT APPLIED — `apify_begin_tesco_run` RPC returns 404 and gate
   `apify-tesco-ie-20261108` is absent. service_role cannot run DDL; apply is
   out-of-band via the operator/management connector for project
   ytyzwiqnobxehdqrnzhx. Verify after apply: POST rpc/apify_begin_tesco_run != 404.
2. NO PROD IMAGE for current main — newest ECR tags are `-browsertest`; no
   `cb1e376-prod`. Building one needs the `aws-ecr-deploy-image.yml` workflow
   `image_mode=prod`, gated by the required-reviewer protection on the `aws-prod`
   GitHub environment (a prior prod build from main was rejected pending approval).
Neither can be done with the available service-role/AWS creds. The collector
cannot even start without (1) (its first RPC 404s). Once (1)+(2) are cleared:
register the ECS task-def (pattern smie-prod-browser-probe) running
scripts/tesco-apify-collect.ts (APIFY_MODE=renewal, APIFY_BATCH_LIMIT=25,
APIFY_BUDGET_USD=10), run due renewals (308 due) then expansion, verify prices
on the site, continue batches within $10. SuperValu/Dunnes still ENABLED,
untouched. Native sandbox (PR #362) left unmerged for separate review per owner.

## 8 November 2026 — Tesco Apify unattended collection BUILT + merged (PR #359, main aa1c57c); two owner-controlled gates block the production run

Built and merged the unattended Tesco Apify production refresh. All code is in;
execution is blocked only on two DELIBERATE human-controlled boundaries (below).

ARCHITECTURE (the smallest adapter around the existing guards):
- Transport corrected. The `service_role` key is a PostgREST key, NOT a Postgres
  SQL executor, so it cannot run the supervised collector's `do $runner$`
  blocks or the privileged `tesco_internal.*` functions. Migration
  `20261108200000` adds narrow, parameterised **SECURITY DEFINER** RPCs — one
  per supervised transaction boundary — granted ONLY to service_role:
  `apify_begin_tesco_run`, `apify_reserve_tesco_request`,
  `apify_record_tesco_page`, `apify_close_tesco_run`,
  `apify_record_identity_verification`. No arbitrary-SQL endpoint; no
  reentry-approval INSERT grant; no new Auth account; the restricted
  `tesco_internal.record_verified_hold_reentry` is UNTOUCHED. Scope: ordinary
  renewal/expansion of already-proven mappings only. Receipt idempotency,
  positive regular price, lease ownership, due recheck and the 24h
  pending/recent exclusion are all enforced inside the RPCs; identity is
  re-validated in TypeScript (`validateTescoCollectedIdentity`) before the
  record/finalise RPC. Clubcard/promo never enter the price path.
- Dedicated egress gate `apify-tesco-ie-20261108` (separate from the blocked
  direct-AWS `vercel-dub1-canary-20260920` and the workspace gate), so the
  campaign never disturbs their cooldowns/leases.
- Adapter `src/lib/tesco-apify-fetch.ts` renders each Apify item into the EXACT
  `application/discover+json` envelope the existing `parseTescoCollectedPage`
  reads — ONE parser, ONE identity path. The synthetic HTML is clearly labelled
  (`x-smie-evidence-origin: synthetic-apify-adapter; not-a-tesco-response`) and
  the ORIGINAL Apify payload + its own hash are preserved as provider evidence
  (`tesco_apify_provider_evidence`), distinct from the adapter-HTML hash.
- Runner `src/lib/tesco-apify-collection.ts` + entry `scripts/tesco-apify-collect.ts`
  (service-role client, real Apify API client, one run per URL so one request =
  one run = one budget unit; $-budget guard; 10s pacing).
- Reusable verification `tesco_identity_verifications`: identity records (stable
  price/promotion-excluding fingerprint, canonical+Tesco snapshots, decision,
  rationale, method, rule_version, model, source refs, reusable_until), NOT a
  price-write approval — renewals rerun a cheap identity check; any change / new
  conflict / stale rule version invalidates reuse.

FRESHNESS corrected (empirically established, actor parsebird/tesco-scraper):
back-to-back runs of one SKU showed `scraped_at` is the actor's per-run
retrieval time (advanced 20:38:51 → 20:38:57 → 20:39:21), `product-scraped`
BILLING is inconsistent for identical work (0 then 1), and there is NO
cache-hit/age field. So an uncached upstream read CANNOT be independently
proven from the provider response. Policy: require `scraped_at` in the run
window (necessary), record level `in_window_unproven_cache`, and HOLD
missing/out-of-window results. Billing is NOT used as a freshness signal.

AI acceptance gaps fixed (tesco-identity-assessment.ts): (a) contradictory
model facts now block acceptance; (b) each assessment binds to a stable
identity fingerprint; (c) stale rule-version assessments cannot authorise a
write. 91 unit tests across the new/changed modules pass; validate (CI run
42523732284) passed; merged PR #359.

TWO OWNER-CONTROLLED GATES REMAIN before the production run (both by design,
NOT something the agent bypasses):
1. **Apply migration `20261108200000`** via the privileged Supabase connection.
   service_role cannot run DDL and there is no Postgres superuser connection /
   Supabase management token in the agent environment (confirmed: no exec_sql
   RPC, the apify_* RPCs + gate return 404/empty until applied). This matches
   the established process where migrations are applied out-of-band through the
   Supabase management tool.
2. **Approve the `prod` deploy image build.** The `aws-ecr-deploy-image.yml`
   workflow's `aws-prod` GitHub environment has a required-reviewer protection
   rule; a `prod`-mode build from `main` was rejected pending that approval. The
   image for `aa1c57c` must be built+pushed, then the ECS task-def runs
   `scripts/tesco-apify-collect.ts` (env: APIFY_TOKEN, NEXT_PUBLIC_SUPABASE_URL,
   SUPABASE_SERVICE_ROLE_KEY, APIFY_MODE=renewal, APIFY_BUDGET_USD=10).

Baseline at build time: 492 fresh trusted Tesco prices; 308 due for renewal
(priority); 2,379 resolved mappings. Campaign Apify budget $10 (account cap $19
unchanged; MTD usage ~$0.02). SuperValu/Dunnes unchanged. Once both gates are
cleared the first guarded tranche runs in Fargate, prioritising the 308 due
renewals, then continues automatically through eligible batches within $10.

## 8 November 2026 — Apify `parsebird/tesco-scraper` read-only acceptance test PASSED for retrieval; EXPOSED stale/mismatched Tesco mappings (identity gates must run before any price is trusted)

Ran the agreed bounded, read-only acceptance test of the third-party provider
**Apify actor `parsebird/tesco-scraper`** against 10 eligible existing Tesco
Ireland product URLs, driven from our authorised AWS-credentialed runtime (same
account/role as production; the actor itself executes on Apify infra, so no
tesco.ie request left our AWS egress and the blocked direct route was NOT
re-triggered). Token read from Secrets Manager `smie-prod/apify` (stored as JSON
under key `smie-prod/apify`); never logged, never in a URL.

Provider run: id `gg8WgR2kkMJXffsQk`, actor `v6Dx4kBtxWYDAd55V`, dataset
`ZXqXQB2Tgr4tHp0MK`, region `IE`. Started 2026-11-08T18:51:18.551Z, finished
2026-11-08T18:51:22.652Z (run time ~4.0s). Evidence (10 dataset items, 67,455
bytes) sha256 `6a97d18af75e643bc50012866f69f3fd3de3a4e02e51cb82a1d6fb65a62f3ed8`.

RETRIEVAL verdict — PASS. All 10 URLs returned usable Irish-storefront data in
EUR: expected SKU (`product_id`), region IE, regular shelf price, brand, GTIN,
`pack_size`/`pack_size_unit`/`net_contents` (quantity + pack), variant/name,
stock status, and promotions. Promotional/Clubcard prices are returned as a
SEPARATE `clubcard_price` + `promotions[]` block, distinct from the regular
shelf `price` (e.g. SKU 257267584 Carmex: regular €3.50, Clubcard €2.80; SKU
274416918 Gillette: regular €13.50, Clubcard €9.00). Freshly retrieved: every
item's `scraped_at` was 2026-11-08T18:51:22Z — a live read at request time, not
cached. So the provider demonstrably reaches tesco.ie where our direct AWS
route is 403-blocked.

IDENTITY verdict — the test did its job and surfaced a real data-quality
problem. For the SKUs where we hold a canonical brand/EAN, the LIVE Tesco
product frequently does NOT match our stored mapping:
- Brand match to canonical: 0 of 4 SKUs that have a canonical brand.
- EAN/GTIN match to canonical: 1 of 7 SKUs that have a canonical EAN (only SKU
  254877356 Tesco Easy Cook Long Grain Rice 1kg matched, gtin 05000119309228).
- Concrete mismatches: SKU 322842145 mapped as Alpro oat milk → live = Califia
  Farms; 313855241 mapped Kellogg's Cornflakes → live = Nestlé Go Free gluten
  free; 257267584 mapped Vaseline Lip Balm → live = Carmex; 274416918 mapped BIC
  razors → live = Gillette Mach 3; 275356601 → live = Kinder; 259417448 "Ripen
  at Home Avocado" → live = Tesco Ripen at Home Kiwi; 260300754 eggs SKU returns
  a different GTIN than canonical. Several canonical rows also lack brand/EAN to
  compare at all (missing identity evidence recorded per SKU in the artifact).
This means the SKUs in these mappings are stale or re-pointed; the live prices
are real but would attach to the WRONG canonical product if trusted blindly.
This is exactly why collection keeps the exact-SKU/brand/barcode/quantity/pack/
variant identity gates and the reviewed mapping-repair path — the provider
replaces only the blocked fetch, never the verification. NO mapping was changed
and NO price was written on this evidence; repairs remain a separate reviewed
step.

Budget / charges (honoured "free credits, no subscription, no paid overage"):
Apify account plan STARTER (`isPaying:true`, pre-existing — NOT created or
upgraded by me). Month-to-date usage was $0.00 against a hard `maxMonthlyUsageUsd`
cap of **$19** (the existing overage guard; left unchanged). This run's ACTUAL
charge was **$0.01795** (1 actor-start + 10 `product-scraped` events), absorbed
by the included monthly credit, far under the cap. No plan, limit, or overage
setting was modified. `maxItems:10` bounded the run as a second guard.

Read-only / isolation confirmed after the run: egress gate
`vercel-dub1-canary-20260920` UNCHANGED (cooldown_until 2026-11-10T18:22:06Z,
blocks 5/5, 0 successes, no lease); zero new `tesco_direct_collection_pages`
(the direct-route ledger and its 24h recent-request exclusion are intact — the
2 excluded SKUs 303350127/318168902 were correctly skipped when selecting the
10); zero `price_observations`; zero `scrape_runs`. SuperValu/Dunnes schedules
both still ENABLED, untouched. Full per-SKU evidence retained in the run dataset
(`ZXqXQB2Tgr4tHp0MK`) and the local diagnostic artifact.

Attempted 10 / usable 10 / failures 0 / missing-canonical-identity-to-compare:
4 SKUs lack a stored brand and/or EAN. Where this leaves Tesco: we now have a
DEMONSTRATED working retrieval route (Apify) that returns Irish EUR pricing with
full identity + Clubcard/promo separation and fresh reads. Integration,
scheduling and further AI development stay PAUSED per instruction until live
retrieval is demonstrated — which this test now does — and pending an owner
decision to proceed; the mapping mismatches this test exposed must be handled by
the reviewed repair path before any Apify-sourced price is finalised.

## 8 November 2026 — Corrected-config browser test (Chromium's ACTUAL identity) from AWS → still HTTP 403; two AWS browser configs now tested, both blocked

Re-ran the browser acceptance test from the intended unattended AWS runtime
after correcting a configuration fault in the earlier run. The earlier browser
image hardcoded a spoofed desktop Mac Chrome 124 user-agent (and a spoofed
Accept-Language); that config is not what Playwright/Chromium actually presents.
The corrected build removes the hardcoded UA and the spoofed Accept-Language and
lets Chromium use its own identity (keeping only `locale: 'en-IE'`), capturing
the real UA and Chromium version in the diagnostic output.

Result of the corrected test: HeadlessChrome/145.0.7632.6 on Linux x86_64
(real UA `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko)
HeadlessChrome/145.0.7632.6 Safari/537.36`) still received HTTP 403 /
`access_block` from Tesco's edge on AWS datacenter egress.

What this demonstrates — and what it does NOT: this shows that the corrected
browser configuration (Chromium's genuine Linux headless identity) is also
blocked from our AWS egress. It does NOT establish that the hardcoded Mac UA
caused the earlier 403, nor that any particular identity would or would not
clear the edge. Two distinct AWS browser configurations have now returned 403
(spoofed Mac Chrome 124 UA, and genuine Linux HeadlessChrome 145); both are
consistent with an edge decision driven by AWS datacenter egress rather than by
the specific browser string, but this test set does not prove the cause.

Owner exceptions (both honoured narrowly, explicitly NOT retailer Retry-After):
the owner authorised TWO separate ONE-TIME documented exceptions to OUR OWN 48h
application timer — exception #1 for the first (Mac-UA) test, exception #2 for
this corrected test. Each moved ONLY gate `vercel-dub1-canary-20260920`'s
`cooldown_until` to now (counters/history preserved) and self-closed when the
real 403 re-applied a fresh 48h cooldown. No permanent bypass; no other gate
changed; `claim_tesco_egress` and the request-exclusion window untouched.

Exception #2 record (this test):
- Gate BEFORE (recorded immediately prior): cooldown_until 2026-11-10T13:49:42Z,
  consecutive/total blocks 4/4, 0 successes, leased_until null.
- Exception applied 2026-11-08T18:21:02Z: cooldown_until → now, counters
  preserved.
- Launch verified BEFORE touching the cooldown: Chromium 145.0.7632.6 launched
  successfully in the corrected image (no Tesco request made for the check).
- Evidence (task smie-prod-browser-probe rev4, image `1ce3444-browsertest`, prod
  VPC/subnets/SG/task role, eu-west-1, run `d90ef1f6-1288-4ab3-aa4a-911ddc2e51f4`):
  product 303350127 → HTTP 403, outcome `access_block`, 5956ms genuine browser
  navigation, region IE, body sha256
  `f104df875cafa045ca53894ceb087f3eb6be52d72407159ad3eae63d086a1a61`, captured
  2026-11-08T18:22:00.799Z, no product parsed, no SKU/price available.
- Probe made exactly 1 request, STOPPED on the first block, charged 1 request to
  the ledger, wrote NO price (pricesWritten 0; run inserted 0 / target 0),
  released its lease, and recorded the block via the supported control path.
- Gate AFTER (self-closed): cooldown_until 2026-11-10T18:22:06Z, consecutive/
  total blocks 5/5, 0 successes, lease released. Read-only confirmed (no
  price_observations, no finalisation, no mapping change).

How the test was built/run (all merged): the bounded probe drives the existing
`collectTescoDirect` in probe mode with the headless-browser transport injected
(PR #351 browser transport, #352 probe-via-collector accounting, #353 browser-
image CI workflow, #354 Dockerfile copies scripts/, #356 removes the hardcoded
UA/Accept-Language and records Chromium's actual identity).

Where this leaves Tesco unattended collection: every direct network route we
have been able to test from AWS so far (plain fetch, and the browser route in
two configurations) returns 403 at Tesco's edge. We have not found an AWS-egress
configuration that reaches Tesco, and the evidence points at the datacenter
egress rather than the request shape — but we have not proven that cause, and
further probing from the same egress is bounded by our 48h cooldown and the
no-repeated-probing rule. The remaining viable paths are the ones needing an
owner decision/resource
and not testable from here: (a) a paid Tesco-tolerant data provider — concrete
costed recommendation already on file: Apify `parsebird/tesco-scraper` (verified
tesco.ie, EUR, gtin/pack/price; free-tier $1.99/1,000, est. ~$30–54/mo usage at
500–900/day; needs an Apify token stored as `smie-prod/apify`); (b) a collector
on an owner-provided always-on machine with permitted egress; (c) an agreed
Tesco feed/permitted access. Integration/scheduling/AI acceptance stay paused
until a working accepted route exists. SuperValu/Dunnes remain on their existing
schedules; no manual runs; no scraping service purchased.


## 8 November 2026 — browser (Playwright/Chromium) Tesco collector BUILT + tested; bounded live test HELD until cooldown clears

Assessed the owner's three no-subscription options and built the browser-based
AWS collector so one bounded live test is ready to run the moment the egress
cooldown permits. NO live Tesco request was made (the gate is still quarantined).

Gating fact: the diagnostic 403 I recorded put `vercel-dub1-canary-20260920`
into a 48h cooldown — `cooldown_until = 2026-11-09T23:29:59Z` (now 2026-11-08
~11:1x UTC, ~36h remain). The owner said to test only "when the cooldown
permits", so the single bounded Playwright test WAITS; firing now would bypass
the stop-condition just recorded. `claim_tesco_egress` will refuse until then,
and the probe runner treats that refusal as a hard stop.

Options assessed:
- Browser collector on existing AWS (the one to test): reuses the exact
  production parser + identity gates — a Playwright page load replaces ONLY the
  fetch, producing the same HTML -> `parseTescoCollectedPage` -> identity/price
  checks unchanged. Acceptance is genuinely untested; a real browser fingerprint
  may clear the Akamai edge a bare fetch did not, but that is unproven. Cost:
  Chromium must be baked into the image (the slim runner has the `playwright`
  npm pkg but NO browser binary/libs), ~+400MB image, heavier Fargate task
  (seconds + hundreds of MB RAM per page) and ongoing Chromium/markup upkeep.
- Always-on-machine collector: $0 extra infra, unattended, but couples freshness
  to one external machine's power/connectivity/availability (owner-side; I can't
  stand it up from here).
- Agreed Tesco feed / permitted access: cleanest if it exists; availability and
  price unestablished (owner to pursue in parallel).

Built this session (ready, no live request):
- `src/lib/tesco-browser-fetch.ts` — `fetchTescoCollectedPageViaBrowser()` renders
  a Tesco page with headless Chromium and returns the SAME `TescoPageResponse`
  shape, reusing a new shared `classifyTescoHtmlOutcome`/`isTescoChallengeHtml`
  (extracted from the fetch path, behaviour unchanged — 28 core tests still pass)
  so access_block/rate_limited/ok/unsafe_redirect classify identically.
- `scripts/tesco-browser-probe.ts` — bounded read-only runner: claims the egress
  lease (refuses if cooldown/lease not clear), <=10 products one at a time with
  10s pacing, stops + `mark_tesco_egress_blocked` on access_block/rate_limited,
  `mark_tesco_egress_success` on a clean genuine retrieval, releases the lease,
  and reports per product: SKU match, IE region, regular EUR shelf price
  (Clubcard/promos kept separate — parser returns only `price.actual`), brand,
  quantity, pack/variant, final URL, capture time, HTTP outcome, body SHA-256.
  It writes NO price_observations, NO finalisation, NO mapping change.
- `Dockerfile` — `--build-arg INSTALL_BROWSER=1` installs Chromium + deps into
  `/ms-playwright` (OFF by default, so the normal web/worker image is unchanged).
- Tests: 7 new browser-fetch cases (genuine ok / challenge / 403 / 429+Retry-
  After / off-site redirect / renderer failure / unsafe URL); 81 targeted Tesco
  tests pass; tsc + eslint clean.

Next (after 2026-11-09 23:29 UTC): build the browser image (INSTALL_BROWSER=1)
via the existing ECR workflow, run the one bounded ECS probe from the prod VPC
against <=10 eligible tesco.ie URLs, and report the fetch evidence FIRST. Do not
describe Tesco scraping as working unless the browser route returns a genuine
live price. Collector integration / scheduling / AI acceptance remain paused.
SuperValu/Dunnes stay on their existing schedules; no manual runs launched.

## 8 November 2026 — diagnostic block recorded; Apify acceptance test BLOCKED on missing token; pricing corrected

Step 1 (block reconciliation, done): recorded the diagnostic 403 through the
supported control process — `mark_tesco_egress_blocked('vercel-dub1-canary-20260920',48)`
(HTTP 204). The deployment-path gate is now `consecutive_blocks=3, total_blocks=3,
total_successes=0`, `last_block_at` 2026-11-07T23:29:59Z, cooldown_until
2026-11-09T23:29:59Z (48h quarantine). The direct request will NOT be repeated
during the window. Campaign ledger: 831 requests charged since 31 Oct (the
diagnostic probe itself claimed no lease and wrote nothing, so it did not consume
the campaign request budget; the block is recorded as an egress-gate event).

Steps 2–4 (Apify acceptance test) BLOCKED — no Apify credential exists. Secrets
Manager holds only the 8 existing app secrets; there is no Apify token in
Secrets Manager, SSM, repo env, or anywhere reachable. I will not paste a token
in chat, purchase a subscription, or enable paid overages. The ≤10 eligible
tesco.ie product URLs and their canonical identities are staged and ready to run
the moment a token is available.

SINGLE SETUP STEP NEEDED (secure, no secret in chat): the owner
1. creates a free Apify account and generates an API token
   (Apify Console → Settings → Integrations → Personal API token), then
2. stores it in AWS Secrets Manager under the existing secure prefix, e.g.
   `aws --profile smie-prod --region eu-west-1 secretsmanager create-secret \
      --name smie-prod/apify --secret-string '<APIFY_TOKEN>'`
Once it exists I read it with the existing admin/SSO access and pass it to the
one-off ECS acceptance-test task as a task-scoped env override — no Terraform
change, no new IAM identity, and nothing committed. (For the LATER unattended
worker to read it continuously, a Terraform `secret_arns` addition would grant
the ARN to the least-privilege execution role — but that is deferred until after
access is demonstrated, per the pause.)

Step 5 — PROJECT_STATE pricing CORRECTION (the earlier entry was wrong):
- The **Gold $1.39/1,000 rate requires the paid Business subscription**; it is
  NOT available on free credits. On free credits the only applicable rate is the
  **Free tier event price, $1.99 per 1,000 products**.
- **Apify free credits are DOLLAR-denominated** (monthly platform credit, ~$5 on
  the free plan), not a product-count allowance. ~$5 / $1.99 per 1,000 ≈ ~2,500
  products of free testing — ample for a ≤10-product acceptance test.
- Subscription-inclusive recurring estimate (usage PLUS the monthly plan fee the
  discounted per-event tiers require), at daily refresh:
  - Free tier ($1.99/1,000, $0 plan, but limited free $-credits): 500/day =
    15,000/mo ≈ **$30/mo usage**; 900/day = 27,000/mo ≈ **$54/mo usage** — only
    viable once paid (free $-credits won't cover a full month at this volume).
  - Discounted tiers need the paid plan fee ON TOP of usage (e.g. Business for
    the $1.39 rate). The realistic recurring cost is **plan fee + usage**, not
    usage alone; exact plan fee depends on the Apify tier chosen and is not yet
    confirmed from a logged-in account.
- Unmeasured costs (explicitly flagged): the monthly Apify platform/subscription
  fee itself; any per-run minimum-billing; failed/retried-run overhead; and our
  SEPARATE Bedrock AI identity-assessment cost. None of these are captured by the
  per-1,000-product figure.

Pause honoured: no collector integration, scheduling or AI development proceeded.
SuperValu/Dunnes remain ENABLED on their existing schedules; no manual runs were
launched.

## 8 November 2026 — FRESH Tesco fetch proof from AWS runtime: BLOCKED (403/Akamai); concrete provider decision needed

Ran a bounded, read-only egress proof from the EXACT intended unattended runtime
— a one-off ECS Fargate task on `smie-prod-cluster`, deployed worker image
`b9b1a92-prod`, same VPC / public subnets / `sg-0f382e9d266cbb4dc` / task role /
eu-west-1 as `smie-prod-scheduled` and `smie-prod-sqs-consumer`. It mirrored the
production `directFetch` exactly (Chrome UA, `en-IE` accept-language, canonical
`https://www.tesco.ie/shop/en-IE/products/<sku>` URL, 20s timeout, follow
redirects, same `looksBlocked` detector) over ≤10 product requests, stopping on
the first terminal condition. It wrote NOTHING (verified after: gate counters
still 0 success / 2 blocks, pending pages still 24, no lease claimed).

FRESH result (not a stale counter): request 1 → **HTTP 403, Akamai challenge
HTML** (70,746 bytes, 226ms, content-type text/html), `hasApollo:false`,
`mentionsSku:false` → classified `challenge`; the probe stopped immediately
(1 of 10 used). This is a genuine current TLS+HTTP exchange that COMPLETED with
a 403 challenge, confirming the AWS datacenter egress is blocked at Tesco's edge
today — consistent with the historical 403, now freshly re-observed from the
real production route. Accepted unattended Tesco access remains UNPROVEN and, on
this evidence, is not available from the direct AWS route.

External access is therefore necessary. CONCRETE RECOMMENDATION (one provider):

**Apify — "Tesco Scraper — UK & Ireland" actor (`parsebird/tesco-scraper`).**
- Verified Tesco Ireland support: explicitly covers tesco.ie, EUR prices, Irish
  departments; accepts `region: "IE"` or tesco.ie product/search/category URLs.
- Fields available (match our identity + price needs): `gtin` (EAN/barcode),
  `brand_name`, `name`, `pack_size`+`pack_size_unit`, `net_contents`,
  `price` (shelf, EUR), `unit_price`+`unit_of_measure`, `promotions` with
  start/end + clubcard flag, `in_stock`/`status`, `product_id` (URL SKU),
  category path. Reads the logged-out public site data (standard online prices).
- Access demonstrated: the actor advertises working tesco.ie extraction via
  Tesco's own public JSON (no login/proxy). NOT yet demonstrated by US against
  our mappings — a paid trial run is required to confirm before committing.
- Pricing: pay-per-event, product-scraped per 1,000 = $1.99 (Free) / $1.79
  (Bronze) / $1.59 (Silver) / $1.39 (Gold); compute + proxy included. 1,000
  free platform credits to trial.
- Cost at daily refresh (the task's volume basis):
  - 500 products/day × 30 = 15,000 fetches/mo → **~$30/mo** (Free rate) to
    **~$21/mo** (Gold).
  - 900 products/day × 30 = 27,000/mo → **~$54/mo** (Free) to **~$38/mo** (Gold).
  - Note: this actor renews by product URL/keyword at 1 billed event/product, so
    there is no separate per-page discovery multiplier; retries are absorbed in
    the event price. (The task's "~15,000 base fetches" assumes multi-page HTML
    fetching; the actor bills per saved product, so our effective volume equals
    the product count, ~15k–27k events/mo.)
- Limitation: a third-party actor (not an official Tesco feed); subject to the
  actor's continued maintenance and Tesco's structure. We keep ALL existing
  identity/evidence gates — the provider only replaces the blocked fetch, never
  the verification.

Fallback considered (NOT recommended as first choice): **ScrapingBee** generic
proxy — a Tesco product page needs JS rendering + premium proxy = 25 credits/req
(stealth 75). 15,000 req/mo = 375k credits and 27,000 = 675k credits both fit
the $99/mo Startup plan (1M credits). But tesco.ie acceptance is NOT demonstrated
and we would still have to build + maintain Tesco anti-bot handling and parsing.
Apify is cheaper at our volume AND ships the Tesco-specific extraction.

AI cost (separate, as required): identity assessment uses the existing Bedrock
Claude path. ~1 generateObject call per verified/uncertain product at renewal;
at ~15k–27k assessments/mo and a few ¢ per short structured call, on the order
of low-hundreds €/mo at most, and only on products that reach assessment
(most renewals are unchanged and need no deep inference). Exact figure depends
on how many products trigger deep inference vs reuse of prior evidence.

SINGLE CONCRETE DECISION NEEDED FROM OWNER: approve a paid Apify trial +
subscription for `parsebird/tesco-scraper` (budget: the Gold tier ~$21–38/mo at
500–900 daily products, plus a one-off trial on the free credits to confirm
acceptance against our mappings). On approval I will: wire the provider behind
the existing egress-gate/lease/cooldown/identity gates (provider replaces the
fetch only), run a ≤10-product real acceptance proof, then continue the
unattended DB adapter, mapping verification/repair and scheduler work and fix
the assessment-consistency / evidence-binding items before relying on the AI
module for acceptance. No IP rotation, repeated probing, challenge solving, or
static-IP assumption was used. Paid Pepesto discovery remains NOT authorised.
SuperValu/Dunnes continue on their existing schedules, untouched.


## 8 November 2026 — independent AI identity assessment for Tesco mappings (built + tested); unattended fetch route STILL BLOCKED

Added `src/lib/tesco-identity-assessment.ts`: an independent AI second opinion
on Tesco mapping identity, sitting BESIDE (never replacing) the deterministic
gate. It reuses the existing deterministic validators
(`independentExactIdentity`, `classifyTescoMapping`/`classifyTescoReplacement`,
barcode/pack/variant helpers) and the existing `MachineAssessment` ->
`approvedReview` -> guarded-finalisation path; it adds no new privileged SQL
endpoint and no new schema.

Design + enforced safety invariants (15 new tests, 1,095 total pass):
- Candidate DISCOVERY stays separate from VERIFICATION. This module only
  verifies a concrete (canonical, fresh live Tesco product, peers) triple that
  discovery proposed, via Bedrock (`resolveAgentModel`, AWS task role, no key)
  with a strict Zod schema -> `verified_exact | rejected | uncertain` plus the
  supporting per-attribute facts (sku/brand/barcode/product-type/flavour/
  quantity/pack/selling-unit) and a rationale.
- A `verified_exact` MachineAssessment is emitted ONLY when the model AND the
  deterministic gate agree. Model `rejected`/`uncertain` -> HOLD even if the
  deterministic gate would pass (fail-closed on disagreement). The model can
  NEVER turn a deterministic rejection into an acceptance — confidence alone
  never authorises acceptance; `approvedReview` still requires
  `independentExactIdentity(current)` downstream.
- The emitted assessment pins `mapping_id`, `source_page_id` and
  `source_body_sha256`, so a changed page/snapshot between assessment and write
  (stale approval) fails the existing binding.
- Tesco identity is kept separate from cross-retailer equivalence: peers only
  corroborate the Tesco item's identity; the verdict carries no price-comparison
  claim. SuperValu/Dunnes collection is untouched and remains operational.
- Tests cover misleading names, wrong flavours, equal-weight multipacks
  (2x290g vs 4x145g), wrong quantities, barcode conflicts and stale approvals,
  and assert the model cannot override a deterministic reject.

EXTERNAL BLOCKER (unchanged, re-verified live) — unattended end-to-end Tesco
collection cannot be PROVEN because the required `scheduled job -> accepted Tesco
response` step has never succeeded from AWS:
- Egress gate `vercel-dub1-canary-20260920` (the shared AWS/Vercel deployment
  path): 0 successes, 2 blocks. AWS datacenter egress returns 403
  (`docs/tesco-recovery-plan.md` section 6, `docs/tesco-direct-collection.md`).
- Gate `workspace-supervised-20260929` (ChatGPT workspace, `enabled=false`): its
  2 successes came from the workspace, not AWS ("not Vercel failover").
Single concrete owner decision to unblock: authorise a paid retailer-tolerant
fetch provider (EU/residential rendering) fronting the Tesco fetch behind the
existing egress-gate/lease/cooldown/identity gates — est. a few hundred EUR/month
for ~2,900+ fetches/mo — OR provide an approved alternative accepted egress.
Paid Pepesto discovery remains NOT authorised and was not enabled. No IP
rotation, repeated probing of the blocked gate, or static-AWS-IP assumption was
used. Current fresh trusted Tesco prices: 503 (coverage target remains 600–900+,
gated on the fetch route).

What deploys now: the AI assessment library + tests (worker-side, no migration).
What waits on the owner decision: proving the live unattended sequence end to end.


## 7 November 2026 — governor ACTIVATED: alert channel live, schedules re-enabled, governed catch-up running

With all three governor migrations verified applied in production (independently
re-checked: both tables REST 200, hardened RPCs present incl. `acquire` 5-arg and
`retailer_governor_state()` returning `deadline_until`/`generation`, both retailer
rows initialized), completed activation of the daily Dunnes/SuperValu refresh.

1. **Alert channel configured + delivery verified.** Set
   `scrape_alert_email = colin@supermarket.ie` (tfvars) and applied — worker task
   defs now carry `SCRAPE_ALERT_EMAIL=colin@supermarket.ie` alongside the existing
   `RESEND_API_KEY` secret, with `DISABLE_OUTBOUND_EMAIL=false` and
   `APP_ENV=production` (so `outboundEmailBlocked()` is false and
   `channelConfigured` is true). Verified delivery end-to-end with a test send via
   Resend to colin@supermarket.ie from the watchdog's sender
   (hello@mail.supermarket.ie): accepted, id 01a1b6c1-…, no error. NOTE: the
   deployed WEB image (d81d019-prod) predates this and reports
   channelConfigured=false over HTTP — alert delivery is a WORKER-path concern and
   the scheduled watchdog runs on the worker, which is correctly configured.
2. **Watchdog governor RPCs succeed.** Ran scrape-watchdog via the deployed worker
   (`smie-prod-scheduled`, image b9b1a92-prod): governor RPC calls succeed with NO
   PGRST202 and no telemetry_unavailable; it reported real freshness (dunnes 908 /
   supervalu 1083 displayed prices overdue >30h) and the degraded-SuperValu streak.
3. **Schedules re-enabled (reviewed Terraform, PR #346).** Restored
   dunnes/supervalu triggers to the git-tracked `enabled_schedules` default and
   applied. Live: dunnes `cron(10 5 * * ? *)` ENABLED, supervalu `cron(20 5 * * ? *)`
   ENABLED, watchdog `cron(45 7 * * ? *)` ENABLED, all on `smie-prod-scheduled:6`.
   (One apply stalled on an expired SSO token leaving a self-owned stale S3
   `.tflock`; re-authed, force-unlocked my own lock, re-applied cleanly.)
4. **Governed Dunnes catch-up running.** Confirmed no active dunnes/supervalu
   scheduled_full run first (the long-standing `running` rows are orphaned
   Tesco/discovery statuses, not active collection). Launched a one-off
   `CRON_JOB=dunnes-scrape-trigger` task → run `vercel_dunnes_20261107220645`,
   **target_count 1053** (full eligible inventory, not the old 1,000 cap), 211
   batches. The governor paces it precisely: `window_count` pinned at 30,
   `total_requests` climbing 30/window, `breaker_open=false`, `total_denials=0`.
   Early outcomes are healthy: mostly `unchanged` (prices confirmed current), a
   few `inserted`, and the only failures are benign `no_confident_match` /
   `no_search_results` — NOT denials (proving blocked≠not-found holds live).

Step 5 reconciliation (snapshot while the Dunnes catch-up is still draining):
- Dunnes displayed prices overdue >30h fell from 908 to **776** and continues to
  drop as the governed run proceeds (≈22–26 products/min effective). `inserted`
  low and `unchanged_count` dominant: most displayed prices are confirmed current,
  not changed. Benign no-match failures ≈ normal catalogue drift.
- SuperValu overdue >30h is still **1083/1083** — its catch-up has NOT run yet.

SuperValu catch-up: deliberately NOT started concurrently (the task requires
SEQUENTIAL catch-ups). It should run after the Dunnes run drains, OR will be
covered by the now-enabled daily 05:20 UTC schedule tomorrow. The ~30 req/min
governed pacing means each full-inventory run takes tens of minutes to a couple
of hours (the intended overnight spread), so completion is asynchronous via the
SQS consumer.

Outstanding/monitoring: let the Dunnes catch-up finish and then run (or let the
schedule run) SuperValu; after both, reconcile successful checks vs
rejected/unavailable products vs remaining overdue displayed prices. Networking
unchanged (ephemeral public-IP Fargate); 30 req/min default unchanged.


## 7 November 2026 — database restored,116 Tesco renewals and targeted selection

The existing supermarket-ie Supabase project was restored on7November through the connected management tool. ACTIVE_HEALTHY status and SQL access were verified before any Tesco request. The restored ledger retained502 fresh trusted Tesco offers,692 charged requests since31October and14 protected pending reservations. No infrastructure, credentials, egress gate setting, cooldown or identity safeguard was changed.

The supervised collector then processed all133 eligible offers initially expiring on8November in batches of at most10, advancing automatically between ordinary batches under the standing authorisation. Final database reconciliation:116 new guarded renewal observations, four unavailable/no-regular-price offers, three pack holds and ten unacknowledged reservations. Fresh coverage remains502; total charging is825/1,000, leaving175. Total pending is24 (the original14 plus ten from this continuation). No pending URL was re-fetched. There is no active collector lease, and no eligible renewal expiring before9November remains; the remaining17 old observations are deferred/pending and must not be described as renewed.

The SQL connector intermittently reported a two-minute confirmation expiry. Interrupted invocations were reconciled from database pages/receipts and closed with the existing owner-conditional cleanup before advancing to unrequested products. A supervisor interruption with six completed products and no pending write was resumed through the existing resume protocol, preserving the original batch and counters. Read-only permission inspection confirmed Supabase was already set to Allow all actions; no permission expansion was made or requested as a batch prerequisite. A pending reservation remains an unknown outcome, not proof of a Tesco denial.

Added an optional ordinary-selection --mapping-ids filter so an independently reviewed eligible product can be collected without sending requests for known mismatches earlier in the bulk selector. It accepts1–10 distinct validated UUIDs within the batch limit, treats UUID case consistently, filters before deduplication/limit, and checks the returned IDs again. It only narrows ordinary renewal/expansion selection: pending/recent, failed status, prior-success, freshness, shared-SKU exclusion when requested, live identity, immutable mapping, lease/cooldown, receipt and guarded finalisation rules remain unchanged. It cannot be combined with resume, evidence-only acquisition, acquisition-page handoff or audited hold re-entry. The selected immutable run snapshot still supports normal resume without resupplying IDs. All 155 collector and 50 identity tests passed, along with supervised TypeScript and lint. GitHub CI run42385639500 also completed validate successfully. The branch was updated with concurrent main changes after GitHub continued to report validate as missing at the merge gate; live expansion remains blocked until a normal merge succeeds.

Independent source review identified Green Isle Yorkshire Puddings230g as an ordinary, non-held expansion candidate. Retained manufacturerGREEN ISLE, barcode05391520183188, structured/net230g, marketing explicitly12 light and crispy Yorkshire puddings and12 portions corroborate canonical Green Isle12 Yorkshire Puddings230g. A separate new guarded live fetch is still required after validate and merge; no retained price has been promoted. Several other ordinary candidates have known juice/drink, recipe, size, count or completely unrelated-product conflicts and must not be fetched merely to fill a batch. This operator CLI change requires no database migration or ECS rollout. Automated Dunnes/SuperValu governor deployment, migration and schedule status remains as recorded in its separate operational entries.

## 7 November 2026 — production governor migrations APPLIED and database verification passed

Applied the three reviewed files from the deployed `b9b1a92-prod` worker's
main-history revision through the authenticated Supabase migration connector.
The source files were applied unchanged and in order. Supabase records the
actual apply timestamps as migration versions (as with earlier connector applies):

| Repository migration | Production version | Migration name |
| --- | --- | --- |
| `20261107150000_retailer_request_governor.sql` | `20261107152618` | `retailer_request_governor` |
| `20261107173000_retailer_governor_recovery_hardening.sql` | `20261107152633` | `retailer_governor_recovery_hardening` |
| `20261107181500_retailer_network_attempt_ledger.sql` | `20261107152638` | `retailer_network_attempt_ledger` |

Production verification at 15:27:59 UTC confirms both tables and all five
current RPC signatures exist. RLS is enabled on both tables; anon/authenticated
have neither table SELECT nor RPC EXECUTE; service_role has the intended
permissions. Functions remain SECURITY INVOKER. The obsolete RPC signatures
were removed by the hardening migration.

Executed rollback-only checks AS service_role against the actual production
functions: requests 1–30 allowed and request 31 waits; only the first half-open
caller receives a probe; stale-generation success cannot clear a newer block;
a one-hour Retry-After remains enforced beyond the shorter breaker cooldown
and cannot be shortened; the real-attempt ledger increments atomically. All
checks passed and their mutations were rolled back. No retailer requests or
price observations were created. The attempt ledger remains empty.

Initialized only the two normal governor rows (`dunnes`, `supervalu`) with
zero counters, closed breakers and no deadlines. `retailer_governor_state()`
returns both rows. Sent the PostgREST schema-reload notification. Local focused
governor/queue/watchdog tests passed 58/58; GitHub validate is green for the
deployed worker commit. Security advisors introduced no new warning/error;
the two additional informational RLS-without-policy findings are the intended
service-role-only internal tables.

The database prerequisite is COMPLETE; this is not a claim of a completed
price refresh or end-to-end AWS verification. Kiro's latest deployment record
has both collection schedules DISABLED and the watchdog ENABLED on task defs
`:5`. No AWS configuration changed in this database step. Next: verify the
live worker's service-role RPC calls via the watchdog, configure the
owner-designated operations recipient and verify delivery, re-enable the daily
retailer schedules through reviewed Terraform, run the governed catch-ups
without overlapping work, and reconcile successful checks/rejections/displayed
observation ages. Alert delivery and fresh-price results remain outstanding.

## 7 November 2026 — governor hardening (review fixes) + collection schedules PAUSED

Independent review of the request governor found four correctness gaps; all are
fixed, with regression tests, and the fail-open behaviour is removed. While the
governor migrations are not yet applied, the Dunnes/SuperValu collection
schedules are PAUSED (watchdog kept enabled).

Schedules: `aws_scheduler_schedule.cron["dunnes-scrape-trigger"]` and
`["supervalu-scrape-trigger"]` are now DISABLED (git-tracked default of
`var.enabled_schedules` edited to drop both triggers; `scrape-watchdog` remains
ENABLED). Applied via a targeted `tofu apply` (0 add / 2 change / 0 destroy);
verified live DISABLED/DISABLED/ENABLED. Re-add the two triggers (reviewed PR)
only after the governor migrations are applied and verified.

Fixes (all in the durable layer so they hold across concurrent tasks/restarts):
1. **Exclusive half-open probe.** After cooldown the breaker no longer closes
   before the probe resolves. `acquire_retailer_request_slot` grants an
   expiring, exclusive probe lease (`probe_token` + `probe_leased_until`) to
   exactly ONE caller; concurrent callers stay blocked until it resolves/expires.
2. **Generation-bound recovery.** Each open advances a `generation`.
   `record_retailer_success` only clears the breaker when it carries the CURRENT
   generation AND the active probe token; a stale in-flight success records
   reachability but cannot clear a newer cooldown.
3. **Durable full deadline.** A long Retry-After is persisted as an absolute
   `deadline_until` (max of existing/cooldown/hint, never shortened) and enforced
   across deliveries and restarts — not clamped to the SQS 900s delivery cap.
4. **Network attempts ≠ queue deliveries.** New `retailer_network_attempts`
   ledger counts REAL transient attempts per (run, product); the batch routes use
   it (not SQS deliveryCount) for the MAX=4 exhaustion decision. A paused batch is
   RE-ENQUEUED as a fresh message and the current delivery is ACKed, so paused
   redeliveries never consume a product's retry budget or push valid work to the
   DLQ (maxReceiveCount=10).

Removed fail-open: if the governor RPCs are absent, `acquire` now throws
`GovernorUnavailableError` and `withRetailerRequestSlot` DEFERS (raises
`RetailerBlockedError`, makes NO retailer request) — the worker re-enqueues and
waits. Unavailable safeguards pause collection rather than run ungoverned.

DEPLOYED (7 Nov): the corrected worker image `b9b1a92-prod` is live on both
worker task defs (`smie-prod-scheduled:5`, `smie-prod-sqs-consumer:5`); the
consumer rollout COMPLETED and started cleanly. Web untouched (`smie-prod:16`).
Because the migrations are not yet applied, the fail-closed design means the
consumer would DEFER any retailer request — and the schedules are PAUSED anyway,
so no collection occurs until re-enabled. Verified schedule states live:
dunnes/supervalu DISABLED, watchdog ENABLED.

ORDERED MIGRATIONS for ChatGPT to apply (authenticated Supabase), in order:
  1. `supabase/migrations/20261107150000_retailer_request_governor.sql` (base)
  2. `supabase/migrations/20261107173000_retailer_governor_recovery_hardening.sql`
  3. `supabase/migrations/20261107181500_retailer_network_attempt_ledger.sql`
Verify after apply: `retailer_request_governor` and `retailer_network_attempts`
exist; `retailer_governor_state()` returns rows (no PGRST202). THEN re-enable the
two schedules (reviewed PR re-adding them to `enabled_schedules`), run the
governed catch-up per retailer, and reconcile price freshness against the
1,053 (Dunnes) / 1,851 (SuperValu) targets.

Tests: 1,072 pass. `retailer-governor-sql.test.ts` (PGlite, all three
migrations) proves the exclusive single probe, generation-bound stale-success
rejection, durable 1-hour deadline, and the attempt ledger;
`retailer-request-governor.test.ts` proves defer-on-unavailable (no request) and
probe/generation-bound success; `dunnes-batch-governor.test.ts` proves paused
redeliveries don't exhaust the per-product budget and a pause re-enqueues + acks.
Default 30 req/min per retailer and the existing ephemeral-IP networking are
unchanged.

## 7 November 2026 — DEPLOYED: daily schedules + governor worker image (migration + alert recipient OUTSTANDING)

Rolled out the daily Dunnes/SuperValu refresh and the reliability-governor
worker image to AWS prod. Governor code (PRs #338, #339) and the daily cron
(PR #336) are now on `main` at `a0b77a9`. Deployed via the authorised local
Terraform workspace (account 611622961299, eu-west-1); web image untouched.

What is LIVE and verified:
- Worker image `a0b77a9-prod` (digest sha256:99f36aac…) built via the ECR
  workflow from `main` (temporary `aws-prod` main deploy-branch policy added for
  the build, then removed; existing OIDC role, no new identity).
- `tofu apply` (2 add / 12 change / 2 destroy) moved `smie-prod-scheduled` and
  `smie-prod-sqs-consumer` to the new image (task defs `:4`), updated the
  sqs-consumer service, re-pinned the scheduler RunTask IAM policy to the new
  scheduled revision (same actions/PassRole targets + existing `:*` wildcard —
  reviewed, no privilege change), and set the three retailer schedules to DAILY:
  Dunnes `cron(10 5 * * ? *)`, SuperValu `cron(20 5 * * ? *)`, watchdog
  `cron(45 7 * * ? *)` — all ENABLED, targeting `smie-prod-scheduled:4`.
- sqs-consumer reached steady state (1/1, rollout COMPLETED) and started cleanly
  on the new image, polling all topics. Web service unchanged (`smie-prod:16`,
  `d81d019-prod`, 2/2). Networking unchanged (ephemeral public-IP Fargate).
- Default rate-limit ceiling is 30 req/min per retailer (env vars unset → code
  default), matching the agreed value.

OUTSTANDING (two operator inputs this workspace cannot supply):
1. **Migration not applied.** `supabase/migrations/20261107150000_retailer_request_governor.sql`
   is NOT yet in prod (verified: `retailer_request_governor` REST → 404;
   watchdog `retailer_governor_state()` → PGRST202). This workspace has only the
   PostgREST service-role key (REST), not a Postgres DDL connection string or a
   Supabase access token (checked Secrets Manager, SSM, env, GH secrets — none).
   By design the governor FAILS OPEN until the RPCs exist: collection runs
   UNGOVERNED (today's pre-#338 behaviour) with a one-time warning, never
   crashing. **The rate limit and circuit breaker are therefore NOT yet active.**
   Apply the migration with a DB-level credential to activate them (no redeploy
   needed afterwards).
2. **Alert channel not deliverable.** `SCRAPE_ALERT_EMAIL` is empty on the
   deployed task defs (no recipient is stored anywhere in the repo; it is a
   documented operator input). A manual watchdog run confirmed the code refuses
   to claim delivery: it logged `ALERT NOT DELIVERED — channel unconfigured`.
   `RESEND_API_KEY` is present; only the recipient is missing. Set the
   `scrape_alert_email` tfvar (or the env) and re-apply to enable delivery.

Catch-up: deliberately NOT run. Today's daily slots (05:10/05:20) passed with no
run (last runs were 5 Nov, old Mon/Thu, 1,000-capped); the watchdog correctly
flagged both as missed. A 2,500-target catch-up now would be UNGOVERNED (burst,
unpaced) — contrary to the whole point of this change — so it is held until the
migration activates the governor. The daily schedule next fires 8 Nov 05:10/05:20.

Verification evidence: manual `scrape-watchdog` run (exit 0, HTTP 200) detected
the two missed daily slots with correct per-retailer grace and the SuperValu
degraded streak; reported governor telemetry unavailable (PGRST202) without
crashing; and refused to deliver the alert (channel unconfigured).

Daily refreshes are NOT yet fully active in the intended governed form: the
schedules and worker image are live, but the governor is dormant (fail-open)
and alerting is log-only until the migration and alert recipient are supplied.

## 7 November 2026 — reliability governor for automated Dunnes/SuperValu collection

Added a shared per-retailer request governor to the AUTOMATED Dunnes/SuperValu
collection path, ahead of activating the daily (~2,900 checks/day) refresh.
Tesco's supervised collector and its own egress gate are untouched.

New durable state (`supabase/migrations/20261107150000_retailer_request_governor.sql`):
table `retailer_request_governor` (one row per retailer) plus SECURITY INVOKER,
service_role-only RPCs `acquire_retailer_request_slot`, `record_retailer_denial`,
`record_retailer_success`, `retailer_governor_state`. Atomicity across
concurrent SQS-consumer tasks and restarts comes from a row lock
(`select … for update`) and persisted state, mirroring the `tesco_egress_pool`
pattern.

Behaviour (`src/lib/retailer-request-governor.ts`, wired into
`dunnes-queue-worker-base` and `supervalu-direct-worker-base`):
- EVERY outbound request — product fetch, each search query, and every retry
  delivery — passes through `withRetailerRequestSlot`, which consumes one token
  from a fixed-window bucket. Default ceiling 30 req/min per retailer, env-tunable
  (`DUNNES_MAX_REQUESTS_PER_MINUTE` / `SUPERVALU_MAX_REQUESTS_PER_MINUTE`, plus
  window/breaker vars) with no redeploy. Rate-limit-driven pacing naturally
  spreads the workload across the overnight window.
- Waiting for a rate-limit slot or a shared cooldown is NOT a network attempt:
  the client sleeps and re-acquires (bounded by `*_MAX_ACQUIRE_WAIT_MS`, default
  120s) without consuming the product's bounded retry budget and without
  finalising it as failed.
- Access denials/throttling (HTTP 403/429/5xx, timeouts) are recorded as
  denials and remain a DISTINCT signal (`RetailerBlockedError` /
  `Transient*Error`) — a blocked response is never collapsed into
  "no search results" or a not-found/no-match outcome. A 404/parse/no-match is
  not a denial and does not trip the breaker.
- Circuit breaker: after N consecutive denials (default 5) the retailer's
  breaker opens for a cooldown (default 900s); `acquire` then returns `blocked`
  so workers pause that retailer, the batch is redelivered (not failed), and
  one half-open probe is allowed after the cooldown. A success resets the streak
  and closes the breaker.
- Backoff now honours `Retry-After` (delta-seconds and HTTP-date, including long
  values up to SQS's 900s delivery cap) with full jitter; the exponential
  fallback is also jittered to avoid lock-step retry spikes.

Operational alert: the scrape-watchdog reads `retailer_governor_state()` and
raises a high-severity, delivered `retailer_access_blocked` issue whenever a
retailer breaker is open, independent of coverage telemetry. Breaker state is
also returned in the watchdog JSON for monitoring.

Networking: workers remain on public-subnet Fargate tasks with
`assign_public_ip=true` and no NAT (verified live: running consumer task had
ephemeral public IP `108.129.240.83`). The outbound address rotates per task
placement — no fixed-IP/allow-list assumption is safe, and none is made. A
stable egress IP (NAT + EIP, private subnets) remains available but deliberately
unused.

Tests: 1,068 total pass (was 1,034). New — `retailer-governor-sql.test.ts`
applies the real migration in PGlite and proves the ceiling, window refill,
10-way concurrent acquisition (exactly N granted), breaker trip/block/half-open,
success reset and restart durability; `retailer-request-governor.test.ts`
covers Retry-After parsing (incl. long/HTTP-date), jittered backoff,
denial-vs-not-found classification, and the wait/blocked/denial/success
orchestration; `dunnes-batch-governor.test.ts` proves a paused retailer defers
the batch without finalising a product and that retry honours a long Retry-After.
`tsc`, eslint and `next build` (compile) are clean.

Deployment: this is a WORKER-image + migration change (no web image, no release
guard change). Activation and live verification are tracked below; do not treat
merge as activation.

## 7 November 2026 — PR #336 independent review: code sound, STILL NOT DEPLOYED

An independent review of PR #336 (merged to `main` at
`6e4bf47ad42f7b260cf8d229622f719d08ecbd7b`) reviewed the full commit diff
against its parent `9ebfb15` (17 files, +429/−67). Verdict: the implementation
is sound and no code fix is required.

Verified by reasoning + local reproduction:
- Pagination is correct. `select_store_products_for_refresh` applies its
  priority `ORDER BY` + `LIMIT 2500` to fix cohort membership; PostgREST then
  applies the outer `.order('store_product_id')` + `.range()` to paginate that
  fixed set in 500-row pages. Every page re-passes `p_limit=2500` against a
  `stable` function, so offsets are deterministic. The duplicate-ID guard
  rejects a cohort shift; a later-page error throws rather than queueing a
  partial inventory. No omissions or silent truncation.
- Safeguards preserved: exact-SKU/resolved-URL eligibility, trusted-price
  provenance, receipt idempotency (`runUuid:batchIndex`), batch sizes, and the
  rule that a failed identity/availability check never advances the old
  observation time are all untouched.
- Overdue monitoring is independent of run success for the two scheduled
  stores: `retailer_coverage_current` is built `FROM stores(values supervalu,
  dunnes) CROSS JOIN ...`, so it always emits a row per scheduled store for the
  watchdog's `daily_overdue_products` to attach to. Latent coupling only: if
  `SCHEDULED_RETAILERS` is ever set to a store absent from that view, its
  overdue alert would be dropped — not the shipped default.
- Local validation reproduced the PR's claims: 1,034 tests pass (83 files),
  `tsc --noEmit` clean, eslint clean. GitHub required `validate` check is green
  on the merge commit (the `Vercel` fail is the known-irrelevant status).

Operational note (not a code defect): at 2,500 products with the default
small batches, batch indices beyond ~300 (Dunnes) / ~450 (SuperValu) collapse
to the SQS 900-second delay cap, so a large cohort is delivered as one burst
~15 minutes in. The SQS adapter clamps and logs this (tested). The consumer
buffers and drains at its own concurrency with idempotent receipts, so this is
a pacing degradation at volume, not a correctness problem.

LIVE STATE VERIFIED — daily refreshes are NOT active:
- EventBridge schedules are still the OLD `cron(... ? * MON,THU *)` for
  `smie-prod-dunnes-scrape-trigger` (10 5), `smie-prod-supervalu-scrape-trigger`
  (20 5) and `smie-prod-scrape-watchdog` (45 7). The merged daily cron in
  `infra/terraform/workers.tf` has not been applied.
- The deployed scheduled worker is `smie-prod-scheduled:3` on image
  `df9f0c1-prod` (pre-#336). No `6e4bf47-prod` image exists in ECR; the merged
  commit has never been built.
- The deployed scheduled task def has NO `SCRAPE_ALERT_EMAIL` (nor
  `SCHEDULED_RETAILERS`). Until `SCRAPE_ALERT_EMAIL` + `RESEND_API_KEY` are set
  on the worker, the watchdog's `channelConfigured` is false and alerts are
  logged, not delivered. A green watchdog run must not be read as delivered
  alerting.

Outstanding to activate (per `docs/daily-retailer-refresh.md`): build
`6e4bf47-prod` via the ECR workflow; in the authorised Terraform workspace plan
with `image_tag` pinned to the current web tag and `image_tag_worker` set to the
new image (only worker task defs, consumer service reference, schedule
task-def references and the three daily crons should change); apply; verify the
schedules show daily expressions and target the updated task def; configure the
alert channel; then run per-retailer catch-up if the slot has passed and
reconcile observation ages against the 1,053/1,851 targets.

## 7 November 2026 — daily retailer refresh prepared, NOT DEPLOYED

The owner requested daily SuperValu/Dunnes price checks after seeing 2 November
timestamps. Production SELECTs confirmed 360 displayed SuperValu prices still
dated 2 November; 356 fall outside the existing demand-ranked 1,000-product
selection. Current eligible resolved inventories are 1,851 SuperValu and 1,053
Dunnes. Trusted fresh coverage remains 1,083 and 908 respectively. Both latest
scheduled runs finished on 5 November. The current Mon/Thu cadence plus the
1,000-product cap leaves displayed products without a check on each run.

The prepared change makes the existing EventBridge retailer schedules daily at
05:10/05:20 UTC and scrape-watchdog daily at 07:45 UTC. The scheduled runner and
authenticated producer routes support the database's existing 2,500-product
bound; the selector pages in 500-row requests instead of silently accepting a
capped response. It fetches all pages before queueing and fails on pagination
errors/duplicates. Existing SQS processing and exact-identity protections stay
unchanged. Watchdog detection now uses daily slots/two-hour grace and separately
counts displayed observations older than 30 hours, so run success cannot mask
incomplete refresh coverage. Test fixture types from previous Tesco work were
completed to unblock the required TypeScript/build validation; no Tesco runtime
or matching policy changed.

This is NOT a production rollout. This session has no authenticated AWS deploy
identity, and the AWS console returned Site Unavailable. No schedule, ECS task
definition, retailer request or price observation has changed. Activation needs
the new worker image and a reviewed plan in the existing authorised Terraform
workspace, preserving the live web image/configuration. The protected
web-image-only release guard must remain unchanged. See
`docs/daily-retailer-refresh.md` for scope, acceptance checks and rollback.

## 5 November 2026 — next20 source targets attempted and reconciled

PR #333 passed required validate and merged. The next two selected source tranches,20 previously unchecked mappings from the original671 cohort, were then attempted through the existing supervised evidence-only collector. Seventeen captures are durably saved and three reservations remain pending. No completed or pending retailer URL was repeated. These checks inserted no prices; fresh trusted Tesco coverage remains502.

Production reconciliation confirms692 requests charged since31October, leaving308 under the original1,000 cap. Pending reservations increased from11 to14. The gate lease is released and all stopped invocations were reconciled; no collector is currently active. In the original671 cohort,42 now have completed new source-only checks and629 lack a completed new check. Of those629, three were attempted in this continuation and are pending;626 have not yet been attempted. Do not describe all629 as untouched, or the17 saved captures as17 new trusted prices.

A connector response explicitly reported that its SQL confirmation expired after two minutes. Other capture checkpoints were not acknowledged around interruptions. Completed database rows were reconciled before advancing to the candidates not yet requested. The second and fourth interrupted runs were closed with the normal owner-conditional cleanup, retaining pending reservations and cooldowns. No unacknowledged capture mutation or retailer request was replayed, no source was retimestamped and no security control changed.

The saved multipacks include Muller Rice6x170g, Glenisk4x105g, Kellogg's Squares4x28g, Walkers6x25g, Philadelphia4x35g, Felix4x10g and Pedigree Rodeo7sticks123g. Peer headings that list one unit's mass cannot establish a whole-pack match automatically; existing identity and quantity checks remain required. Jacob's Malted Milk200g, Flahavan's Jumbo Oat Flakes500g and Green Isle Yorkshire Puddings230g passed ordinary source identity checks but still lack a fresh independent matching peer for audited re-entry. A read-only search across all fresh Dunnes/SuperValu offers found no matching Malted Milk200g, Jumbo Oat Flakes500g or Yorkshire Puddings230g offer; the organic1kg oats are different and were not substituted. Some other pages are unavailable, have recipe/formulation conflicts or remain insufficiently identified. All are evidence outcomes, not approvals.

Keep progressing by triaging retained identities and selecting new supported evidence targets, preserving budget for separate live-price requests. The308 remaining requests cannot cover626 untouched mappings plus price verification. Broader acquisition beyond the existing cap requires a separate budget decision; it is not implied by the size of the remaining investigation queue. Pending URLs and material mismatches remain excluded.

## 5 November 2026 — audited ham replacements reach 502

PR #332 passed required validate and merged before collection resumed. Rechecking the existing retained repair shortlist against current production state found two newly eligible, one-to-one replacement hints: Brady Family Traditional Ham80g and Brady Family Crumbed Ham80g. Both were processed through the existing audited stage, separate current source capture, source-verified activation, immutable one-use approval and separate fresh guarded price request. All four collection runs completed successfully; both price requests were accepted and both approvals consumed.

Production reconciliation confirms 502 fresh trusted Tesco prices. Cumulative charging since31October is672/1,000, leaving328 requests. Eleven historical pending reservations remain untouched; no new unresolved request or collector lease remains. Of the original671 historical mappings,25 have new source-only checks and646 remain without one. These are investigation candidates, not ready price offers.

Fresh source proved manufacturerBRADY FAMILY, exact respective retained barcodes, structured80g/net80g and the Traditional versus Crumbed recipes. Fresh independent Dunnes and SuperValu full80g product records corroborated each canonical identity. Old mismatched ham titles/SKUs, including misleading nitrite wording, remain only in immutable repair history and were not inherited as product claims. No retained-source price was promoted; no other retailer mapping was relabelled. There was no new parser/database change or ECS deployment.

The remaining reviewed repair hints are blocked by shared old SKU ownership, absent fresh matching peers, insufficient complete identity, or protected recent/pending targets. McCain is already fresh and was not fetched again. Shared old-SKU hints remain excluded by the existing one-to-one repair guard; do not remove that guard to increase coverage. A future audited separation workflow would need to retain every original owner, bind the replacement to an independently proven canonical identity and confirm a unique target with a new source before activation. Existing quantity, peer, held-URL and unknown-reservation safeguards remain unchanged.

## 5 November 2026 — continuous recovery verified at 500

The continuous recovery session completed five separately fetched guarded live prices: Barilla Pesto Rosso200g, Knorr Creamy Vegetable Soup579g, Green Isle Baby Carrots450g, Tesco Tuna Chunks in Brine4x145g and Cirio Plum Peeled Tomatoes400g. Database reconciliation confirms 500 fresh trusted Tesco offers, 668/1,000 charged requests and 332 remaining. All five one-use approvals were consumed. No new pending reservation was created; eleven historical unknown reservations remain untouched. Completed runs have released their supervisor leases.

PR #331 passed required validate, merged normally and its private net/drained migration was applied and verified. Node/SQL proof and identity/parser/transaction suites passed all250 local tests; TypeScript and lint passed. The helper is SECURITY INVOKER with execute restricted to postgres. Security advisory output remained unchanged. Raw source quantities408g and250g remain immutable; only independently corroborated net580g/400g was used for new live prices. Other retailer peers were neither relabelled nor declared equivalent.

A supervisor interruption was reconciled from the durable approval ledger: two decisions existed, so processing resumed at offset2 and recorded only the remaining three. Workspace maintenance had removed a dependency symlink target; npm ci restored the pinned dependencies before resuming. No completed URL or unknown reservation was replayed.

Thirteen further source-only checks since the earlier ten-product tranche inserted no cached prices. Of the original671 eligible historical mappings,23 now have new source-only checks and648 have not yet received one. These648 are investigation candidates, not648 ready price offers; retained evidence already identifies material blockers for many. The latest two source checks found Batchelors title200g versus structured250g without an explicit net declaration, and Jacob's Mediterraneo crackers title/net8x31.25g versus structured per-unit31.25g. Both remain held. Jacob's additionally has a mass-only250g peer and canonical title, so fixing arithmetic alone cannot waive the explicit inner-count proof. No draft multipack migration was applied. Organic celery lacks a complete same-pack independent anchor; loose courgette lacks supported selling quantity and sweet potato's explicit800g conflicts with canonical1kg. Preserve all these holds.

Further expansion requires positive pack evidence or audited mapping corrections, rather than automatically retrying held URLs or spending requests on known identity conflicts. The571 never-proven mappings still require an explicit initial-enrolment workflow. This checkpoint is a completed supervised session, not a background job; no collector is currently active. Continue authorised work from the durable ledger, keeping the original1,000-request cap and avoiding repeated confirmation between routine batches.

## 5 November 2026 — continuous acquisition and explicit pack proofs

Eight further source-only captures completed without price writes or new pending reservations. Fresh trusted Tesco coverage remains 495; conservative charging is now 658/1,000, leaving 342. Eleven historical pending reservations remain untouched and no collector lease is active.

The next guarded recovery route recognises a manufacturer-led offer under an abbreviated, unbranded canonical name only with matching original identity, exact product words, full source title/structured quantity and a fresh independently matching manufacturer peer. Other peers remain unverified. The Barilla Rosso wording exception is bounded to that manufacturer and recipe; its retained ingredients match the independently checked Dunnes offer. Conflicting brands, recipes, counts, quantities and GTINs still fail.

A second narrow proof reconciles drained retailer structured mass with explicit whole-pack net mass only when title and net contents agree exactly, structured mass equals the explicit drained total, and all counts agree. Raw source snapshots remain immutable. Node parsing, approval and live verification use the same positive projection; the database independently checks it through a private invoker-only helper. The newly captured tuna and Cirio tomatoes satisfy this proof. Processed peas do not: structured302g differs from explicit drained293g, so that offer stays held. Galia melon is unavailable and the Glenisk target redirects unsafely; neither is retried.

Five candidates are awaiting independent approval and separate new live price requests after required validate, normal merge and database migration verification. No price from retained evidence is promoted. This supervised CLI/data change requires no ECS rollout. The source-only lane still requires genuine prior success, so the 571 never-proven mappings are not silently enrolled. Continue across bounded batches under the existing 1,000-request cap; stop only for an actual blocker, safeguard or exhausted budget.

## 5 November 2026 — first ranked acquisition tranche completes at 495

The newly captured six-egg carton passed a separate guarded live price request
after PR #329 passed required validate and merged. Fresh trusted Tesco coverage
is now 495. This ranked tranche used ten source-only requests and three separate
live price requests, adding three products and leaving seven held. Cumulative
charging since 31 October is 650, with 350 requests remaining under the original
1,000-request cap. No new pending reservation was created; the eleven historical
unknown reservations remain untouched. All three runs are complete and no
collector lease remains active.

The successful products are the 100-count baking cases, two-by-125g pepperoni
baguettes and six large free-range eggs. Retained-source prices were not promoted.
Two other targets are unavailable. Three still lack supported quantities. One
cucumber's old 350g mapping conflicts with the new single-piece offer; its
approval was refused by the database. One squash retains a formulation conflict.
Those unresolved identities and differing retailer peers were not relabelled or
declared equivalent to obtain prices.

The bare trailing egg-count fix recognises an explicit catalogue count; it does
not infer unknown quantities. The matching barcode, original six-pack anchor,
new pieces6/title/net contents and immutable one-use approval remained required.
The unchanged database rejects twelve against the original six-pack. The wider
500-price and 600–900 expansion objectives remain unfinished: five additional
trusted products are needed for 500. Next work should address supported quantity
extraction and audited mapping corrections, preserving all original evidence.

## 5 November 2026 — ranked acquisition tranche reaches 494

Live inventory reconciliation found 2,461 Tesco mappings: 492 fresh and 1,969
without fresh prices. The remaining unique-SKU pool comprised 713 previously
successful and 571 never-proven mappings; 626 further mappings shared 276 SKUs
and 59 lacked a SKU. Of the previously successful unique mappings, 671 were
eligible for source-only capture. These are investigation candidates, not
verified recovery opportunities. No unused live approval remained at that point.

The first ranked ten-product source-only run completed all ten captures with
zero prices and no unresolved request. The run closed successfully before its
final terminal reconciliation read timed out; live status, completed pages,
finished time and released owner were verified directly. No capture was replayed.
Two resulting independent approvals completed separate new guarded live prices,
raising fresh Tesco coverage to 494. Cumulative charging is 649 since 31 October,
leaving 351 of the original 1,000 requests; eleven historical pending
reservations remain preserved.

Fresh count evidence recovered the 100-case product. Exact two-by-125g evidence
supported the pepperoni baguette. A cucumber approval was refused by the
database because the original 350g mapping conflicts with the new single-piece
quantity; its canonical barcode match alone did not override that constraint.
Glove and available toothbrush quantities remain unknown, another toothbrush
and lardons were unavailable, and the squash retains a formulation conflict.

The egg capture explicitly states six eggs and matches the canonical barcode
and original six-pack mapping. The legacy audit recognised 6 Pack but not the
catalogue title ending Eggs 6. The audit now reads a bare trailing count only
after eggs, with end anchoring that excludes mass and recipe text. Wrong and
missing counts still fail. The database helper was not changed: read-only
production checks accepted matching six and rejected twelve against the
original six-pack anchor. Focused audit/identity tests, TypeScript and lint
passed; further collection requires the required validate check for this revision.
There is no new migration, privilege change or ECS deployment.

## 5 November 2026 — validated expansion reaches 492

A further four-product reviewed batch completed successfully, adding four fresh
guarded Tesco prices. Both untouched Deep River Rock offers passed with the
validated spelling normalizer from PR #327. Separately reviewed mild salsa and
unsmoked turkey offers also passed after primary descriptions resolved their
individual Tesco identities. Doritos, Oakpark and retailer-own-label peers did
not gain verified equivalence from those Tesco receipts.

The database reconciliation is 492 fresh trusted Tesco offers, 637 conservatively
charged requests since 31 October, and 363 remaining under the original
1,000-request cap. This continuation added thirteen products and renewed ten
prices from twenty-five requests; two unavailable products were held. All five
batches finished successfully, released their leases and created no unresolved
requests. The eleven historical pending reservations remain untouched.

At least one hundred products remain eligible for routine four-day renewal;
the visible oldest observations are from 1 November and reach seven days on
8 November. They are not expired today. Expansion remains eight products below
the first 500-price milestone and the wider 600–900 objective is unfinished.
The remaining triaged uncertainties include differing product forms, explicit
flavours and missing independent pack evidence. Keep those holds and request
exclusions intact; deterministic triage alone is never approval.

No collector is active. PR #327 passed required validate and merged before its
runner revision was used for the final four-product run. There was no ECS
deployment or new migration, provider or privilege change.

## 5 November 2026 — 488 fresh prices and bounded brand spelling repair

Three reviewed expansion batches completed eleven requests, adding nine new
trusted Tesco prices and holding two unavailable products. A separate ten-product
renewal batch refreshed all ten prices. Database reconciliation is 488 fresh
trusted Tesco offers, 633 conservatively charged requests since 31 October and
367 remaining under the original 1,000-request cap. All four runs finished
successfully and created no unresolved requests; the eleven historical pending
reservations remain untouched. At least 100 additional products meet the routine
four-day renewal threshold; do not mistake that eligibility for expiry today.

Primary retailer/manufacturer descriptions resolved the Bistro pizza-baguette,
Oral-B Mint/Fresh, John West salmon and tuna naming differences. Canonical,
source and primary-wholesaler barcode evidence established the Bakers Whirlers
130g offer while its mismatched Sizzlers 90g peers stayed unverified. Ingredient
evidence distinguished the Bisto offer from a chicken peer; a loose easy-peeler
peer does not establish equivalence to a 750g pack. No conflicting peer, canonical
identity or historical source was edited to obtain a Tesco price.

The previously unused Triple Cheese pizza-pocket approval completed a separate
live guarded price after normal revalidation. This verifies the PR #325 count
proof route end to end. The earlier Pepperoni request remains pending and was
not retried or recovered from saved SQL.

The mapping audit now normalises only the documented spelling Deep RiverRock
to Deep River Rock. Coca-Cola HBC's Irish brand page uses both spellings:
https://ie.coca-colahellenic.com/en/our-24-7-portfolio/hydration/deep-river-rock
This exact text normalization does not join arbitrary brand words, skip a brand
check, change variant/measure/pack checks, grant approvals or write prices.
Regression cases preserve other-brand, flavour, size and equal-mass multipack
rejections. Previously held URLs remain subject to the 24-hour attempt exclusion;
only untouched reviewed candidates may be considered after validation.

## 5 November 2026 — expansion reaches 479 fresh Tesco prices

The database now reports 479 trusted fresh Tesco offers, seventeen above the
462 checkpoint. Conservative request charging since 31 October is 612, leaving
388 of the original 1,000-request allowance. Eleven unresolved reservations
remain preserved; none may be deleted, retried or treated as a successful price.

Three ordinary reviewed groups used 28 requests and committed seventeen guarded
price receipts. The middle ten-product run resumed only its six untouched URLs
after the original lease expired, preserving four completed outcomes and its
hold counters. All three groups finished successfully with no unresolved pages.
Brand conflicts and unavailable-product redirects produced no prices.

The positive-count migration from PR #325 was applied with unchanged private
invoker privileges and no new security-advisor findings. Its separate pizza
run reserved one request, but the price-checkpoint acknowledgement expired.
That request remains pending and adds no price; the second product was never
requested. Do not replay the saved capture SQL, renew its timestamp or retry
the pending URL. The prior ten pending reservations remain untouched.

The supervisor now joins partial stdout chunks before parsing SQL bridge events
and services a full bounded run continuously. Private stdout journals retain
issued SQL for reconciliation. No collector remains running after the final
eight-product run, and no lease was manually cleared. No ECS deployment, paid
discovery, canonical identity edit, comparison-equivalence expansion or guard
relaxation was required for these new prices.

## 5 November 2026 — database and live whole-pack proof parity

The private hold-review approval function now uses a narrowly scoped positive
proof when a plural, mass-only canonical title meets an explicit counted source.
It re-derives matching manufacturer anchors, recipe/product words, complete
measure, structured source quantity and a fresh peer's explicit matching count
and optional barcode from the server-generated evidence snapshot. Explicit
canonical counts, singular identities, missing counts, different recipes,
changed barcodes/quantities and retailer own labels remain blocked. The ordinary
material_title_conflict function and original retailer-title check are unchanged.

The helper is private, invoker-only and grants no API role execution. Replacing
the existing approval function preserves its identity checks and privileges.
No price, approval, source, canonical identity or existing audit is changed by
the migration. Normal one-time approval and a separately fetched new live page
remain mandatory. The live gap handler recognises packExactnessFailed only for
this positively proven inferred-count discrepancy, with original explicit
counts and measures still checked. Other failure reasons remain blocking.

Transaction tests cover positive server approval through a new live guarded
price receipt, and refusal when peer count is wrong even if the caller submits
a positive assessment. Dedicated SQL proof tests cover nineteen positive and
negative cases and private/invoker privileges. This route is not a source of
production price receipts until its migration and collection are verified.

## 5 November 2026 — resumed recovery reaches 462

Two new live guarded receipts raised fresh Tesco coverage from 460 to 462.
Both one-product runs completed successfully, released their leases and created
no unresolved requests. The renewal preflight returned zero due products.
Conservative charging is now 583 since 31 October, leaving 417 of the original
1,000-request budget. The ten pre-existing pending reservations remain untouched.

One unused approval snapshot became stale after overnight independent-peer
refreshes. It was append-only revoked, independently reassessed against current
peers, and replaced by a new one-use decision before the live request. No old
decision or source record was edited. The other unused approval remained valid
and was consumed normally. PR #323 passed required validation and merged.

The two plural whole-pack pizza-pocket candidates passed the local positive
count validator, but the database's material_title_conflict helper independently
rejected its inferred one-versus-two count. No approval or retailer request was
made for either product. PR #322 therefore fixes the application-side gate only;
it does not establish end-to-end availability of this recovery route. Keep the
SQL backstop intact. A separate narrowly scoped, tested database implementation
must re-derive the positive branded peer count and equal whole-pack measure
before resolving an inferred count; explicit counts, singular identities,
barcodes, recipes, original manufacturer anchors and unchanged source evidence
must remain blocking constraints. Do not bypass the existing function or force
an approval to make the application validator's result succeed.

No collector is running. No price was recovered from an interrupted saved SQL
statement. Verified pairwise comparisons and alternatives remain unchanged.

## 4 November 2026 — reconciled 460-price stopping point

Trusted fresh Tesco coverage is 460, eight above the 452 starting checkpoint.
Nineteen requests were charged during this continuation: eight guarded new
price receipts, eight source-only captures, one held live result and two
interrupted requests whose pending reservations remain preserved. Conservative
accounting now charges 581 since 31 October, leaving 419 under the original
1,000-request ceiling. The ten total pending reservations include the eight
previously unresolved records and two from this continuation. No budget reset.

The eight-target evidence run completed successfully after resuming only its
three untouched URLs. It inserted no prices and created no unresolved request.
Seven current-source repairs were activated with independent review and atomic
audits; the unavailable target stays failed. Four of those seven repaired
products subsequently received guarded live price receipts. One further live
request is pending after a database confirmation stalled; its emitted capture
SQL is saved privately but must never be replayed as a new-timestamp price.
The final two repaired targets were not requested. Their separate approvals
remain subject to current validity and all normal safeguards.

The supervisor process is stopped. A historical run row still says running;
that is stale metadata, not an active collector. Its lease has expired naturally.
Do not clear pending reservations, retry unknown requests or infer success from
a saved SQL statement. The 180-second SQL reply deadline corrects the earlier
90-second/two-minute mismatch, but cannot resolve an indefinitely waiting
connector confirmation. Reconcile the saved capture and immutable ledger before
continuing. No schema, privilege, provider, transport or request breaker changed.

PRs #318–#322 passed required validation and merged. The explicit-count route
has not been used to approve or fetch additional products. Pair-comparison
verification and alternative status remain unchanged; no raw overlap is
reported as a verified comparison.
## 4 November 2026 — explicit counts for positively corroborated whole packs

A measured plural catalogue title without an explicit item count must not be
interpreted as an explicit one-item assertion. For manufacturer-branded offers
only, a source's explicit count can resolve that inferred single-item default
when canonical, structured source and independent peer agree on the complete
pack measure, and that fresh peer positively states the same count, manufacturer,
variant and optional barcode. The original mapping must anchor the manufacturer.
Explicit canonical counts, singular item identities, missing peer counts,
retailer own labels and differing quantities/barcodes remain blocked.

Pack parsing now recognises leading pizza-pocket counts and bounded pizza
wording. All evidence snapshots retain every peer; this does not establish an
unreviewed peer comparison. Independent review, source-bound one-use approval,
a separate live request and all existing breakers remain mandatory.

The resumed eight-target source acquisition completed successfully with no new
unresolved request and no price writes. Seven available targets passed current
source review and received activation audits; one unavailable target remains
failed. Seven separate one-use price-review decisions were recorded. Source
and activation counts remain separate from final guarded price receipts.

## 4 November 2026 — SQL bridge deadline correction

The supervised CLI SQL reply watchdog was 90 seconds, shorter than the
connector's two-minute confirmation window. A committed source checkpoint can
therefore outlive its waiting process, leaving the run unfinished until ledger
reconciliation. All three supervised SQL-bridge scripts now allow 180 seconds
for a database reply. Unknown acknowledgements still stop; the ten-minute gate
lease, thirty-second retailer fetch timeout, pacing, counters, circuit breakers,
request budget and one-attempt transport are unchanged.

Eight reviewed targets were staged as failed with complete prior-state audits
and zero price writes. Five clean current source captures are committed from
the eight-target acquisition, with no unresolved reservation in that run. The
unfinished source run must resume the three untouched URLs after natural lease
expiry and complete normally before any capture can authorise activation.
The five completed URLs must not be fetched again. Private stdout checkpoints
preserve emitted SQL and capture evidence across session interruption.

Coverage remains 456 trusted fresh Tesco prices. Charging the five acquisitions
raises the conservative request total to 573, leaving 427. No source-only capture
is counted as a price; nine earlier pending reservations remain protected.

## 4 November 2026 — recovery checkpoint and supervised interruption

Four additional guarded prices raised fresh Tesco coverage from 452 to 456
across six charged requests. One live check was held for availability/identity;
one request remains pending after the supervisor was interrupted before its
result was committed. Preserve that reservation and never repeat the request
without authoritative reconciliation. The original eight unresolved historical
requests remain preserved as well. Conservative accounting charges 568 since
31 October, leaving 432 under the original 1,000-request ceiling.

The evidence-first repair workflow passed all required GitHub validation and
merged in PR #319. Local verification passed 25 repair transaction tests and
27 independent identity tests, TypeScript and targeted ESLint. Eight non-fresh,
unshared candidate targets passed read-only staging preflight. They have not
yet been staged or fetched and are not recovered prices. Current gate leases
must expire naturally before further repair or collection.

Persist the complete supervised runner stdout to a new private file outside the
repository on every invocation. This preserves emitted source/checkpoint SQL
if an interactive session disappears; reconcile the immutable ledger before
using any saved statement. Never replay a mutation solely because its reply
was lost. An in-flight request with no captured result stays pending.

## 4 November 2026 — evidence-first mapping repair workflow

Unassigned SKUs in retained listing captures are investigation hints when their
structured quantities are absent or captures are old. They do not authorise a
price or live-verified identity. An independently reviewed, fully measured,
manufacturer-branded candidate may provisionally replace a non-fresh mapping's
URL/SKU only under a free supervised gate, unchanged canonical identity,
positive peer corroboration and an atomic prior-state audit. The target stays
failed. No price, observation timestamp or approval is written.

The existing evidence-only collector then fetches that exact target. Activation
requires a completed successful source acquisition after staging, unchanged
staged metadata, explicit structured quantity, unchanged hinted barcode where
present, matching canonical brand/pack/recipe and independent peer support.
The activation appends its source-bound audit and corrects retailer metadata;
it still writes no price. Normal single-use audited review and a separate new
live request remain mandatory for trusted-price recovery.

Both operations use the existing postgres SQL bridge and audit ledger. No
schema, account, privilege, paid provider or collection transport is added.
Current prices, shared SKUs, pending URLs and pending supervised-run mappings
remain protected. Previously attempted destinations require newer source
support rather than an automatic retry. Gate ownership and cooldowns cannot
be changed by repair. Source and prior mapping records remain preserved.


## 4 November 2026 — independent branded whole-pack corroboration

A positively identified manufacturer-branded Tesco offer can use one independent peer when
canonical, source, original mapping and peer positively agree on the manufacturer
and complete pack measure. Retailer own-label offers cannot use this route. An unrelated or conflicting other peer stays in the
immutable evidence snapshot and remains unverified. No peer mapping or comparison
review is changed. Missing corroborating quantities, known barcode contradictions
and genuine canonical/source conflicts remain blocked.

Bounded pudding/dog inflections and ready-to-heat/microwave wording for rice are
recognised during title corroboration. Explicit rice recipes and named pet-treat
ranges remain separate material constraints. Independent AI review, single-use
source-bound decisions, a new live request, ordinary circuit breakers and guarded
finalisation remain required. Production receipts are recorded separately.

## 4 November 2026 — final evening continuation receipts

The completed continuation used 23 Tesco requests: fifteen fresh price checks
and eight source-only acquisitions. Eleven guarded new trusted products raised
fresh coverage from 441 to 452. Three price checks were held for identity or
availability, and one HTTP 503 stopped collection with the normal application
cooldown. After that cooldown expired, a separately qualified eight-product
batch completed without another network error. No failed or unknown SKU was
retried. No renewals were due at preflight; no renewal receipt is counted here.

Fifteen independently reviewed, source-bound one-time decisions were recorded
and consumed. Source acquisition itself wrote no prices. Preparation evidence
from the final acquisition resolved a product-form ambiguity before a separate
live guarded price request. PR #316 passed required validation and merged;
local validation passed nineteen identity and 140 collector transaction tests.
No database permission, migration, egress identity or security control changed.

Conservative ledger accounting now charges 562 requests since 31 October,
leaving 438 under the 1,000-request ceiling. This retains the extra twenty early
renewals included by this continuation rather than silently restoring budget.
All seven historical pending requests and the prior interrupted source request
remain preserved. This continuation created no unresolved request and released
its leases; no cooldown remained active at the final check.

The live strict inventory contains 739 previously successful, non-fresh,
resolved unique-SKU products without pending requests. Its disjoint first-blocker
classification is: 53 barcode-field disagreements, 44 brand-field disagreements,
212 pack/quantity/variant conflicts, 46 missing quantity records, twenty without
retained source captures, and 364 requiring further independent identity or
source-evidence review. These are blocker categories, not verified recoveries
or a complete AI rejection count. Field disagreements need repair-or-conflict
assessment; the final group includes uncertain identities. Shared SKUs and
pending requests are outside this inventory. No mapping repair was made in
this continuation.

Production has 219 raw three-retailer overlaps and zero approved pair reviews,
so independently verified exact triples and approved alternatives remain zero.
The 500-price milestone and wider recovery objective remain unfinished. Raw
canonical overlap, prepared decisions and source-only captures are not prices.
Detailed source evidence and operational identifiers remain protected.

## 4 November 2026 — supervised continuation after interruption

This continuation completed thirteen requests: five held-recovery price checks,
seven source-only acquisitions and one independently reviewed source follow-up.
Four new guarded trusted prices increased fresh Tesco coverage from 441 to 445.
One price identity/availability hold and one HTTP 503 produced no trusted price.
The source-only requests produced no price receipts. The HTTP error stopped
collection and retained the normal fifteen-minute application cooldown.

All seven historical pending requests remain unchanged, alongside the previous
interrupted source request. That request has not been retried or assigned a
successful outcome. No lease remains owned by this continuation. Conservative
accounting charges 552 recorded requests since 31 October, leaving 448 from the
1,000-request ceiling; this includes twenty earlier renewals omitted by the
previous carried-forward estimate. Pair-review classifications remain separate
from canonical price overlap. Detailed evidence remains protected.

## 4 November 2026 — bounded retailer wording

The independent retained-evidence title check recognises stir fry/stirfry,
all purpose/multipurpose and cleaner/cleaning wording. Positive brand, source
provenance, pack, barcode and variant checks remain mandatory. A generic unsized
canonical may use a single peer only when the original Tesco mapping names the
same manufacturer and that peer positively states the same whole-pack measure.
An unspecified peer pack, missing original brand anchor or conflicting explicit
canonical measure remains rejected. Regression cases
reject changed brands, quantities and lemon/lime variants. Attached pack
counts also remain explicit constraints, matching the existing database guard. No database
permissions, approval mechanism or collection safeguards change. Production
results are reconciled separately; a naming match does not approve a peer pair.

## 4 November 2026 — retained formulation details and explicit retailer counts

The continuation following the wider inventory reconciliation completed 22
guarded Tesco requests and added twenty trusted products, increasing fresh
coverage from 416 to 436. Two requests remain held by formulation and brand
checks. Conservative authorisation accounting charges 511 requests, leaving
489; the historical seven pending requests remain protected. One original
stored product title was repaired using retained Tesco and independent Dunnes
captures, with an atomic prior-state audit. That repair is metadata only and
is not counted as a recovered price. A separate brand punctuation exclusion
still prevented its price write.

The source parser now retains bounded public product details for independent
formulation review and unchanged-detail checks on a separately approved live
request. When structured quantity is absent, an unambiguous explicit retailer
title count can be retained with its own provenance. No quantity is inferred
from a bare product name, a pair, conflicting counts or a missing physical
measure. Existing valid structured quantities take priority.

The ordinary validator also distinguishes brand punctuation from decimals,
compares explicit multipacks by total amount, and retains their count checks.
Regression tests protect different brands, changed quantities and counts,
incomplete or conflicting evidence, and changed formulation details. These
changes do not permit retrying recent failed requests or lifting any lease,
network or identity circuit breaker. Further source acquisitions and live
prices require separate production receipt reconciliation.

## 4 November 2026 — broader identity evidence validation

The retained-source inventory review identified lexical and pack-arithmetic
false exclusions. The independent title check now excludes physical measures
from word similarity and recognises bounded apostrophe, plural and spelling
equivalents. Product variants and quantity checks remain separate. Explicit
multipacks compare their total amount while preserving unit counts; a per-unit
amount cannot silently match a different total. Structured source quantities
also constrain peer comparisons when title formatting obscures the measure.

A positively matching canonical barcode establishes the Tesco offer identity
independently of an uncertain peer relationship. Canonical and Tesco brand,
barcode, variant and pack contradictions still block the Tesco price. No pair
review or comparison classification is inferred by this path. A single branded
peer can corroborate a missing canonical brand only with positive source-brand,
canonical-title and explicit equal-quantity evidence.

Regression coverage includes spelling equivalence, multipack totals, changed
counts and weights, different soup variants, hidden title measures, and a
correct Tesco barcode alongside a conflicting peer. The forward private
function replacement preserves existing privileges and invoker rights.
Production receipts and the request budget are reconciled separately.

## 4 November 2026 — continuation production receipts and evidence ceiling

The continuation completed 33 supervised requests: twenty successful renewals,
three newly trusted Tesco products, and ten evidence-only acquisitions.
Fresh coverage increased from 413 at the live continuation preflight to 416.
No HTTP 403, rate limit or transport failure was recorded. All four runs
finished successfully and released ownership; no renewal was then due.

The source-only cohort produced four redirects, five unavailable products and
one available product lacking structured pack evidence. It produced no price
receipts and no independently executable follow-up. Changed packs and
formulations remain blocked. The ordinary selector still returned ten mappings;
independent assessment deferred them for identity conflicts or insufficient
evidence. An eligible selector row is not an identity approval.

Live inventory contains 2,461 Tesco mappings. There are 1,142 previously
successful mappings without a current price. The strict unique-SKU, resolved,
valid-URL, non-pending subset contains 776 products: 756 have a retained Tesco
capture and twenty do not. These two source-availability cohorts are disjoint;
neither is a count of verified recoveries. Separately, 276 shared SKUs cover 626
mappings, 59 mappings lack a usable SKU, and seven historical pending requests
remain protected. Eight non-fresh, unique, non-pending mappings have an existing
latest audit classification of material mismatch; this is an audited subset,
not a complete conflict count. No barcode-backed mapping correction was found.
The title-exact correction candidates inspected remained shared-SKU exclusions.

Conservative authorisation accounting now charges 489 requests, leaving 511.
Production has 206 raw three-retailer overlaps, zero independently approved exact
triples and zero approved comparable alternatives. The target of hundreds more
prices remains unmet: remaining source and mapping evidence must qualify before
further exact price finalisation. No request budget was reset and no cached
source price was promoted. Detailed evidence remains protected.



## 4 November 2026 — supervised source acquisition operation

The existing supervised collector gains explicit `--evidence-only` and
`--evidence-mappings` options for known mappings lacking retained captures.
Selection accepts resolved or failed mappings with exact Irish product URLs, a unique numeric SKU,
a prior successful receipt and an absent current price. Pending and recent
requests are excluded. Each run is bounded to ten requests and uses the
existing owned lease, pacing and network/identity circuit breakers.

The persisted purpose prevents resuming an evidence run as a price run.
Completed pages retain parsed retailer evidence and the original body hash.
The evidence-only checkpoint has no finaliser call or price receipt. A private
invoker trigger also rejects price receipts against evidence-only run identifiers. Subsequent
recovery requires independent assessment, the existing one-time decision and
a new live request after operational exclusions permit it. Only the exact successful, completed
source-only acquisition page is exempt for the separately approved follow-up.
Other recent requests, pending outcomes and failed acquisitions still block.

Before this acquisition operation, the continuation completed twenty guarded
renewals and recovered three additional trusted Tesco prices after the explicit
food-count correction. Production coverage at that checkpoint was 416.


## 4 November 2026 — explicit food count verification correction

The independent and database pack checks now recognise bounded descriptive
count wording for stock cubes and bagels. Examples include twelve reduced
salt beef stock cubes and six wholemeal bagels. Counts remain explicit.
Tests cover different counts at equal total weight, conflicting peer counts,
and single-versus-multipack rejection. The ordinary validator recognises
the same count nouns. Omitted canonical measures still require the existing
audited evidence exception, with positive source checks and a new live fetch.

The forward migration replaces only the existing private conflict checker.
It retains its execution privileges and the existing operational decision
function. Production collection continues through the guarded finaliser.


## 4 November 2026 — wider Tesco recovery production checkpoint

The wider evidence review recorded 61 new one-time recovery decisions.
At the final checkpoint, 61 product requests had completed and 48 had produced
new trusted Tesco prices. Fresh coverage increased from 372 at the start
of the morning review to 415, including five intervening price expiries.
Eleven requests produced identity holds and two products redirected to
unavailable-product categories. All other responses were HTTP 200.
The seven historical pending requests were preserved.

Final strict SKU deduplication found 785 expired, previously successful
one-to-one products without pending requests. Of these, 751 retain
SKU-bound product captures and 34 lack them. There are also 59 mappings
without a Tesco SKU. Earlier non-shared counts included missing-SKU
mappings and must not be described as one-to-one inventory. Separate review of 334 captured mappings without
prior successful receipts found none satisfying both strict current
identity checks and independent canonical barcode support. Discovery
found no automatically executable mapping corrections. These are review
and evidence counts, not projected price writes.

Budget accounting conservatively includes every recorded request since
the original additional-request authorisation rather than resetting at
later restatements. A total of 456 requests were charged, leaving 544.
The collector released its lease after consuming all 61 new decisions.
Production had 203 raw three-retailer overlaps, zero approved exact triples
and zero approved alternatives. Detailed evidence stays protected.


## 4 November 2026 — broader supervised Tesco recovery review

A complete retained-source review examined 797 previously successful,
non-fresh, unique-SKU mappings with captured product evidence. The existing
identity gate passed 90 for independent assessment. Independent review selected
52 for evidence-bound live verification through the existing operational
approval and guarded collection workflow. Production results are reconciled
separately from this candidate count.

The review command now supports `--all-peers` to enumerate missing-price held
mappings with zero or one fresh peer as well as two. This is read-only triage.
The default dual-peer view and the approval/finalisation gates retain their
existing behaviour. Brand apostrophe normalisation handles naming punctuation
such as Jacob's versus Jacobs. Regression coverage checks that different brands,
variants and quantities continue to fail.

The prior completed collection tranche recorded 114 renewals and six newly
trusted Tesco offers in 131 requests. Detailed source evidence and operational
receipts remain in the protected evidence ledger. Public checkpoints contain
aggregate outcomes only.


## 3 November 2026 — offer-comparison UI (PRs #304/#305/#306) RELEASED to AWS prod ECS

The website changes from PRs **#304/#305/#306** are **deployed and live** on
AWS prod. `main` is at
`d81d019e78ccf5c7812c1922fbdc5f15f0718201` (PR #304 `fc7d2cc`, #305 `ceabe79`,
#306 `d81d019`), authoritative `validate` check green. The `vercel[bot]`
status was ignored per the AWS-only platform policy.

**Image:** built via the existing OIDC `Build & push deploy image to ECR`
workflow (`image_mode=prod`) into ECR `smie-prod` as tag
`d81d019-prod` (digest
`sha256:b05c5be2ce7241cbd3de30021ef55f7c63384a1f24e14dc3c91268cd80292d89`).
A temporary `main` deploy-branch policy on the `aws-prod` environment allowed
the build to run from `main` and was removed afterward; no new identity,
secret or reviewer was created.

**Deploy path:** the #306 workflow `aws-prod-ecs-release.yml` could NOT run —
its required inputs do not exist (`PROD_TERRAFORM_TFVARS_B64` and
`AWS_TERRAFORM_DEPLOY_ROLE_ARN` are not configured; the `aws-prod` env holds
only `PROD_SUPABASE_SERVICE_ROLE_KEY`, and the repo has `AWS_DEPLOY_ROLE_ARN`
for ECR builds only). Per the authorised fallback, the release was executed
directly from the existing credentialled Terraform workspace
(`infra/terraform`, `AWS_PROFILE=smie-prod`, SSO AdministratorAccess, account
`611622961299`, eu-west-1) using the real gitignored production
`terraform.tfvars` (set `image_tag=d81d019-prod`; `image_tag_worker` left at
`df9f0c1-prod`). A **targeted** plan
(`-target=aws_ecs_task_definition.app[0] -target=aws_ecs_service.app[0]`)
produced an image-only web task replacement + service update
(`1 add / 1 change / 1 destroy`), avoiding the unrelated pre-existing
sqs-consumer/scheduled env drift (PR #283, `SCHEDULED_RETAILERS` /
`SCRAPE_ALERT_EMAIL`), which was deliberately left untouched.

**Release guard fix:** `scripts/aws-release-guard.mjs` was rejecting the
genuine image-only plan as "web container changed beyond its image" /
"web task attribute changed: enable_fault_injection". Root cause: the guard
compared Terraform's AWS-refreshed `before` against the freshly rendered
`after`, which differ only by control-plane echo of unset defaults
(`portMappings[].hostPort` mirroring `containerPort`; empty
`mountPoints`/`systemControls`/`volumesFrom`; `enable_fault_injection=false`,
`ipc_mode`/`pid_mode=""`). The guard now normalizes these AWS defaults before
comparison (strips empty arrays and mirrored `hostPort`; treats empty/falsy
task attributes as equivalent to null). Negative tests confirm it still
refuses real env, attribute and mount-point changes. The live comparison of
the running `smie-prod:15` task env vs the planned env showed all 24 vars
identical (order-only difference), confirming the plan was truly image-only.

**Result:** `tofu apply` registered task def **`smie-prod:16`**
(image `d81d019-prod`) and updated `smie-prod-svc`. Rolling deploy reached
steady state: single deployment, rollout COMPLETED, **2/2 tasks running**,
both `smie-prod-tg` ALB targets **healthy**. Live verification:
`https://www.supermarket.ie/` 200, `/compare/supermarket-prices-ireland` 200
rendering Tesco/Dunnes/SuperValu with comparison vocabulary
(`equivalent`, `like-for-like`, `review`, `offer`), `/terms` 200. CloudWatch
`/ecs/smie-prod` showed no application errors over the deploy window (only a
benign transient Next.js "Server Action from an older/newer deployment"
during rollover). Migration
`20261103142905_offer_comparison_review_ledger` (table
`retailer_offer_pair_reviews`) was already applied in prod, so the new image
is DB-compatible.

**Rollback:** redeploy image `0ce1565-prod` (previous web task def
`smie-prod:15`) via the same targeted Terraform path. Workers
(`smie-prod-sqs-consumer`, `smie-prod-scheduled`) remain on `df9f0c1-prod`,
unchanged. The supervised Tesco/Dunnes/SuperValu collection operations were
not touched.

**Read-only Tesco checkpoint (3 November, 22:46 UTC):** production shows 367
fresh trusted Tesco offers, 122 at least four days old (116 eligible for
supervised renewal after held/shared-SKU exclusions), 26 ordinary expansion
candidates, 182 raw three-retailer price overlaps, zero approved offer-pair
reviews and seven preserved pending collection pages. The nearest remaining Tesco
expiry is 4 November at 07:14:42 UTC. The supervised Work egress key has
no active lease and its cooldown expired; its `enabled=false` field alone
cannot establish an access block because successful supervised requests
occurred with that value recorded. The previous 368/183 position has fallen
by one through freshness expiry, not a removal or invalidation write. This
read-only checkpoint performed no collection requests or price writes.

**GHA deploy path status:** NOT yet operational without new setup. Making
`aws-prod-ecs-release.yml` runnable with existing access (no new IAM, secrets
or reviewers) is deferred; this release used the authorised local workspace.


## 3 November 2026 — protected GitHub-to-AWS ECS rollout PR #306 (NOT RELEASED)

The owner selected GitHub Actions + AWS OIDC (Option A) instead of sharing AWS
keys or relying on a locally credentialled workspace for each future release.
Branch `feat/protected-aws-ecs-release` / PR **#306** adds manual workflow
`.github/workflows/aws-prod-ecs-release.yml` plus a fail-closed Terraform
release-plan guard and nine regression tests, included in required `validate`.
The workflow takes an existing `main`-history ECR `<sha>-prod` tag, defaults
to plan-only and can explicitly apply the saved plan through `aws-prod`.
It verifies AWS account `611622961299`, ECR image and S3 remote state;
loads the real production Terraform configuration from a protected
environment secret; keeps SQS/scheduled worker images pinned to their existing
state; and rejects ANY Terraform changes beyond a website ECS task-definition
image replacement and website ECS service task-definition reference.
Deployment stability, actual ECS image and customer HTTPS health are checked
after apply. No automatic release on PR merge.

**One-time deployment prerequisites NOT yet verified/configured here:**
`aws-prod` required reviewers + main-only environment branches; a dedicated
OIDC Terraform release role in Supermarket-Prod stored as
`AWS_TERRAFORM_DEPLOY_ROLE_ARN`; and the existing actual production
`terraform.tfvars` provided as protected environment secret
`PROD_TERRAFORM_TFVARS_B64`. Do NOT reconstruct tfvars from repo defaults
(`create_resources=false` would be destructive against existing state).
See `docs/aws-production.md` for setup and rollback. The ECR builder remains a
separate existing OIDC workflow; no need to broaden it.

This is **workflow code under review, not a production deployment**.
No image was pushed, Terraform plan or apply was executed, and no ECS image,
Supabase migration, Tesco collection request or price was changed from
this PR. The comparison UI merged at `ceabe79...` remains awaiting a
`ceabe79-prod` ECR image built from that exact commit and protected ECS
rollout. Tesco's supervised Work collector remains a separate operational
capability; an AWS-hosted Tesco fetch previously received HTTP 403 and must
not be routed through the production deploy workflow.


## 3 November 2026 — offer comparison review ledger merged and migrated; ECS NOT DEPLOYED

PR **#304** was squash-merged to GitHub `main` as
`fc7d2cc3d76f5ce57e8b86b9bbf454c11cf1a41a` after the
authoritative GitHub Actions **`validate`** job passed (lint, full tests,
supervised Tesco/discovery/branded TypeScript checks, behavioural gate and
Next.js build). This implements the offer-pair `exact_product` /
`comparable_alternative` / `not_comparable` / `unverified`
classification and frontend disclosure paths. A genuine exact triple
requires all three verified pairs; unknown relations default to unverified.

Protected Supabase migration **`20261103142905_offer_comparison_review_ledger`**
was applied. Verified: RLS enabled, `anon` has no SELECT,
`authenticated` has no INSERT, `service_role` has SELECT but not INSERT,
validation function is SECURITY INVOKER with no API-role EXECUTE, and an
invalid source-ID/hash positive review failed a rolled-back negative test.
The new ledger has **zero approved comparison reviews**, so **zero
independently verified exact triples or labelled alternatives were added
by this change**. Existing `latest_prices` and all Tesco operational
tables, checks and seven pending pages are unaffected.

**Not yet released:** the SHA-tagged ECR build and Terraform rollout to
`smie-prod-svc` have not run from this session; no AWS credentials/CLI
or supervised Work collector executable are mounted here. The site still
uses its prior image. No Tesco renewals, expansion requests or price
writes were executed by this implementation task. Do not mistake a GitHub
merge or database migration for a live UI deployment or additional Tesco
coverage. Resume the approved supervised collector in its authorised
Node 24/SQL-bridge workspace, with due renewals first, `--exclude-shared-sku`,
10-request maximum batches, normal egress cooldown/lease and guarded
finalisation. Its genuine network/identity breakers remain mandatory.


## 3 November 2026 — offer-level comparison implementation (feature branch; NOT RELEASED)

The owner approved four explicit retailer **offer-pair** relationships:
`exact_product`, `comparable_alternative`, `not_comparable` and
`unverified`. A canonical product and fresh `latest_prices` row are not
proof of cross-retailer exact identity. Exact three-retailer reporting now
requires all three independently reviewed pairwise edges. Review findings
on 183 raw overlapping three-store groups: 130 apparently compatible titles,
22 material contradictions, 15 different-brand/private-label assessments,
16 insufficient titles. These are preliminary inference observations; no
group has independent direct captured evidence from all three retailers,
so they remain raw overlap rather than verified exact triples.

Branch `feat/evidence-bound-offer-comparisons` adds a separate immutable,
RLS-protected pair-review ledger, explicit four-way UI labels beside each
retailer price, retailer pack and normalized unit price disclosure, and
basket-total warnings/exclusions for alternatives, incompatible packs and
unverified relationships. `latest_prices`, the supervised Tesco finaliser
and collection gate are unchanged. No staged Dunnes alternative is
automatically promoted, and absent review records fail closed to unverified.
See `docs/retailer-comparison-policy.md` for evidence semantics,
tests and protected release requirements.

At 14:03 UTC, read-only production had **368 fresh Tesco** prices,
**143** at the four-day renewal threshold, **183 raw triple overlaps**,
**seven** preserved pending pages and no active Work egress lease or
unexpired cooldown. Earliest Tesco expiry is **3 Nov 18:17 UTC**.
This entry does NOT claim new collection, review approvals, migration,
merge or AWS deployment from this branch. Existing supervised renewals
should resume in maximum-ten-request batches in an authorised collector
runtime; do not use direct Supabase SQL as a substitute for live collection.


## 2 November 2026 — One-time supervised Work access retry completed; exception retired

The owner authorised a narrow, auditable single-use exception after inspecting
the only ChatGPT Work HTTP 403 in **2,724 recorded Tesco page requests** (2,662
HTTP 200 responses). The 2 November 19:21 UTC incident is run
`086c1524-8f4b-487c-990a-0a9a9492bb19`, SKU `310180968`, with no Tesco
`Retry-After` header. The original gate cooldown is **4 November 19:21:42 UTC**.
Do not treat the isolated 403 as proof of an IP-wide or permanent ban.

PR **#302**, merged through GitHub's required `validate` check, temporarily introduced an **explicit**
`--one-time-access-retry` option only for a new supervised Work **renewal** run
with `--exclude-shared-sku`, limit at most **10**, and normal `--confirm-run`.
It is incident-bound, not a generic cooldown bypass: the original degraded run,
exact 403 page/URL, absence of `Retry-After`, no newer page and the current
unexpired/leased-free gate are checked under the existing database row lock.
An atomic new `scrape_runs` record contains `oneTimeAccessRetryOf`; a second
claim for that incident fails closed. Ownership checks allow only that run's
lease while the existing cooldown remains unchanged. A subsequent 403 still
immediately stops, records the page and extends the ordinary 48-hour block.
No proxy rotation, paid provider, new Supabase Auth identity, new grants, RLS
change, schema change, identity-validation change or automatic retry is added.

The supervised Work recheck **completed successfully** on 2 November at
21:54:24 UTC: run `8f0709d9-6e8d-4e2b-9536-c3e64d21ad51` recorded **10/10
Tesco pages `ok`**, nine successful guarded renewal receipts and one
`skip_no_price` (SKU `286814636`). No further HTTP 403, quarantine, identity
hold, or unresolved request was recorded. Fresh trusted Tesco products remain
**366**; this was renewal rather than expansion. All **seven historical
pending** pages remain unchanged. The run ledger preserves the
`oneTimeAccessRetryOf` link to the original incident and proves consumption.
The collector released its lease, but the original cooldown was deliberately
**not** changed: it expires 4 November 2026 at 19:21:42 UTC. Ordinary collection
must respect it until a separately reviewed policy adjustment; successful
Work access does not itself authorise another bypass.

The temporary incident-specific CLI/code permission is being removed in a
follow-up protected PR, leaving the recorded audit ledger intact. See
`docs/tesco-operational-recovery-release-20261101.md` for the safeguards.

## 2 November 2026 — Production held recovery restored: 42 trusted Tesco prices

The owner-approved correction is **deployed**. PRs **#299** and **#300** merged
through GitHub's required `validate` check. Protected Supabase migration
`20261102135210_tesco_supervised_operational_recovery` applied successfully.
Its fixed-operation `tesco_internal.record_verified_hold_reentry` remains
`SECURITY INVOKER` in a private schema: no `anon`, `authenticated` or
`service_role` schema USAGE or function EXECUTE; no separate machine Auth
account, arbitrary privileged approval endpoint or human product review.

The existing supervised operator independently reassessed all **93** retained
candidate mappings (first 33 dual-peer, then the other 60). It recorded
**46** one-time evidence-bound decisions; **47** remain held/rejected. The
database rejected the contradictory pack-size/variant source for SKU
`303887500`. Four successful production expansion runs consumed all **46**
decisions and made **46** paced Tesco requests, yielding **42 new trusted
Tesco prices**, **13 new genuine three-retailer comparisons**, **zero
renewals**, and four guarded live holds/redirects. Independent live identity
validation and guarded finalisation were not relaxed.

Verified after reconciliation: trusted Tesco latest offers **324 → 366**;
four-day-fresh Tesco offers **163 → 205**; genuine three-retailer
comparisons **170 → 183**. All original **seven pending** pages (including
the six historical unresolved requests) are preserved. Collector decisions
and uses both count **46**; no active supervisor lease or current cooldown.

An attempted 30-candidate run uncovered SQL-bridge payload truncation in the
large run-state checkpoint. It made **zero pages**, **zero decision
consumptions**, and no price writes. After proving exact run/lease ownership
and zero durable activity, that failed run alone was conditionally marked
degraded, its original malformed state retained inside the reconciliation
record, and its own lease released. Subsequent batches of **10** completed
normally. Keep supervised SQL-bridge batches at most **10** until the
transport has a separately verified larger-size protocol.

Ordinary expansion dry-run initially selected shared-SKU canonical groups.
PR **#301** exposes the already-implemented `excludeSharedSku` selector
through `--exclude-shared-sku` with CLI integration tests and a production
checkpoint. The guarded read-only dry run with this flag selects ten
different, unique-SKU candidates. Complete the required GitHub `validate`,
merge PR #301 normally, then use the flag for bounded ordinary expansion.
Do not treat a dry run as a collected price, retry consumed decisions, clear
historic holds, or resume the unrelated interrupted renewal run.

## 2 November 2026 — Operational recovery merged; pre-deployment database hardening

PR **#299** merged through the required GitHub `validate` check as
`ba2eb0e214b789cb636ffcfd983a351a4642c7fa`. It removes the separate machine Auth
account dependency, using the existing supervised authenticated SQL bridge.
The protected Supabase migration confirmation expired without executing; do not
bypass that confirmation with raw DDL. The **12:36 UTC** read-only preflight
confirms the new function and migration are absent, **zero** review/use records,
**324** fresh Tesco prices, **170** fresh three-retailer groups, **161** due
renewals, no active supervisor/lease, and **seven** preserved pending requests
(the original six plus SKU `312236215`). No trusted prices, comparisons,
renewals, decisions or collection requests were produced by this release work.

An independent isolated-Postgres review caught a database-only false-approval
case: a forged positive assessment could record canonical `1L` against a
`6x1L` source. The normal TypeScript gate already rejected it before any live
price, but the approval boundary must reject it too. The **still-unapplied**
operational migration is corrected before release: sized single units are
counted as one; explicit multipack/count conflicts, compound quantities and
contradictory structured source quantities are rejected; required source
fields and assessment constraints fail closed on NULL. Regression tests invoke
the actual database function with deliberately wrong positive verdicts and
require zero review rows. No already-applied migration is rewritten.

Local helper checks of the 93 persisted candidate manifests pass 92 and retain
one quantity uncertainty: SKU `303887500` says `4 x 145g` but the historical
structured source quantity is 408g. Drained-versus-net weight is plausible but
not established by that manifest, so it remains held rather than being declared
a verified match or a proven mismatch. These are offline evidence checks, not
current approvals, live availability or production recovery counts.

The approval CLI also gains explicit bounded-batch advancement so the initial
33 and subsequent 60 are separate slices, and a fresh independently reviewed
manifest can be processed without re-approving the historical queue. These
selection options do not relax any identity predicate, grant, one-time use,
live-fetch/finalisation guard, request budget or network safeguard. This entry
describes the corrective release work, **not a deployed migration or recovery**.
See `docs/tesco-operational-recovery-release-20261101.md` for the protected gate.

## 1 November 2026 — Tesco held recovery through the existing supervised SQL bridge (feature branch)

The owner explicitly rejected provisioning a separate Supabase machine Auth
account. `fix/tesco-held-recovery-operational-identity` replaces that extra
dependency with `tesco_internal.record_verified_hold_reentry`, an
**SECURITY INVOKER**, postgres-only, non-Data-API database function callable
through the *existing authenticated supervised SQL connector*. No Auth user,
new credentials, generic privileged RPC, service-role approval INSERT grant,
RLS relaxation or human per-product review is required. The previously deployed
machine Auth INSERT branch is removed by the new migration; the authenticated
human-review path remains intact for existing policy compatibility.

For each AI-reviewed candidate, the normal operator script independently
matches the current exact one-to-one Tesco mapping, retained source page/hash,
historical success, canonical identity, peer evidence, barcode/brand/quantity,
pack and variant. The SQL function independently rereads and locks the mapping
and source; compares the *complete* current evidence bundle; checks immutable
source identity, price absence, pending/recent request exclusions and material
brand/barcode/pack/variant conflicts; and appends a 48-hour operational decision
with a fixed database-derived SQL-bridge actor. It never edits mappings,
holds or prices. The existing collector still requires the original plus
fresh live exact Tesco identity, rechecks mapping/peer snapshots and reviews
under lease, consumes each review once and uses guarded/idempotent finalisation.
Shared SKUs, all six historical unresolved requests, pacing, cooldowns,
circuit breakers and 100-request batch caps are unchanged. The 33 dual-peer
candidates remain first, followed by the other 60 and separately eligible
ordinary expansion/renewals, with no forecast of trusted prices before live
fetches. Runbook: `docs/tesco-operational-recovery-release-20261101.md`.

This entry records a branch implementation only; no release, new trusted price,
three-retailer comparison, new approval or held collection is implied until
GitHub validation, protected migration and supervised live reconciliation.

**2 November 10:25 UTC preflight (read-only):** Production has **324** fresh
Tesco prices, **170** true three-retailer comparisons, **161** existing Tesco
renewals due, **zero** review/use rows, no active supervisor/lease, and a
historically expired cooldown (1 Nov 21:47:24 UTC). The original **six**
pending/unknown requests remain. A **seventh** pending URL, Tesco SKU
`312236215`, was introduced by the interrupted 1 Nov renewal run
`a0279c32-af6c-4d4e-9d5a-b5326793a39b` (status `running` but
`activeSupervisor=null`); it is NOT part of the 93 reviewed-held candidates,
and must be treated as unresolved, never automatically retried or cleared.
The 324th fresh price is an ordinary non-held source (SKU `297708302`),
NOT the result of this recovery fix. No recovery claims may include it.

## 1 November 2026 — Tesco supervised fetch timeout hardening (review pending)

A read-only production sample at 20:53 UTC recorded 117 successful Tesco
page retrievals on 1 November (median 6.2 seconds, maximum 18.5 seconds)
and two network_error stops after exactly 20 seconds with no HTTP response
headers (AbortError, SKUs 315397543 and 258147425). Neither provided a 403,
429 or explicit challenge, so evidence identifies a pre-header transport
timeout but cannot conclusively assign responsibility to Tesco versus egress.
The normal 15-minute cooldown and stop policy held; six historical unresolved
requests remained unchanged.

This focused follow-up changes ONLY the one-attempt network deadline from 20
to 30 seconds. It introduces no retries, proxy rotation, circuit-breaker change,
identity relaxation or new write path. Regression tests require the fetch to
remain pending at 20 seconds, abort at 30, never retry, preserve status/phase
and continue to stop on denial/rate limit and incomplete body evidence. The
running renewal campaign remains pinned to approved collector revision
815355cbb53cb418c3a2db26e972b1627c7e10b9; do not swap its code mid-run.

The protected machine-approval migration was applied successfully and its RLS
verified. The required separately authenticated machine approver account is
still absent; zero machine approvals or held-product collection were initiated.

## 1 November 2026 — AI machine-approval release work; Tesco network safeguard stop

Owner expressly replaced PR #286's manual per-product human signing policy
with a separately authenticated, auditable **machine** approval route for
independently corroborated exact identities. This is a new feature branch, not
yet a deployed security policy. The narrow proposal extends the immutable
review ledger with a JWT-derived machine actor/kind, model/source/rationale
and structured independent-validation evidence; it retains source+mapping
snapshots, old holds, six unresolved requests, one-use records, live exact
verification, rate/lease gates and guarded price finalisation. No signed
machine approval or trusted held price has yet been inserted. See

`docs/tesco-machine-approval-release-20261101.md`.

Production read-only preflight: **323** fresh Tesco prices, **zero** existing
hold reviews/uses/revocations, no active supervised run or lease and **six**
preserved historical pending requests. The earlier network-error cooldown
had elapsed. The existing approved collector was run for a full 100-product
renewal cohort, but stopped safely after only **three live Tesco requests**:
**two successful guarded renewals, zero new trusted products, zero triples**.
Run `406ac3c6-257f-45c1-8e6d-200d120f2e1f` is terminal
`degraded/network_error`, `reserved=completed=3`, `inserted=2`, zero new
pending. Do not repeat collection before a legitimate network-access
recovery and normal preflight. Cumulative known 1 November renewals: **115**.

## 1 November 2026, 12:51 UTC — Tesco renewal campaign paused at access safeguard

The approved supervised collector commit `815355cbb53cb418c3a2db26e972b1627c7e10b9`
completed **116 live product requests**, producing **113 successful existing
price renewals** and **zero net new Tesco products or three-retailer comparisons**.
Run `749d24f1-4019-4f9a-9de7-a3ac4e24ab49` reconciled successfully:
100 completed, 98 renewal receipts, two live pages without regular prices,
zero holds/quarantines/pending. It resumed its original lease-bound run
safely after a transient supervisor disconnect at 29 receipts.
Run `e3f79371-5e09-461a-8320-14ff14615efe` stopped terminally as
`degraded/network_error` after 16 completed requests and 15 renewal receipts.
The last Tesco request `315397543` timed out before HTTP headers
(`AbortError`); the approved egress gate is disabled, lease released, and
cooldown set to **13:05:29 UTC**. No new run is started under this
access stop. Exactly **six** historical unresolved requests remain; neither
new run left any pending pages.

Production still contains **323 fresh trusted Tesco prices**. Unrenewed
expiry exposure is **one** on 3 November, **189** on 4 November and
**20** on 7 November UTC. **187** additional unique-SKU products remain
currently eligible by the approved renewal selector, but collection is
halted by the actual network-error safeguard. Product-level audit:
`docs/tesco-supervised-renewal-20261101.jsonl`. The separate PR #286
held-review cohort remains **93 unsigned candidates**, not live prices.

## 1 November 2026 — authorised renewals started; held recovery still review-only

The owner expressly authorised **303** eligible existing Tesco renewals
using approved commit `815355cbb53cb418c3a2db26e972b1627c7e10b9`,
in sequential runs of no more than 100, without changing holds or
collection safety controls. Fresh production preflight at 11:43 UTC:
**323** trusted Tesco prices; **303** four-day renewal eligible;
gate `workspace-supervised-20260929` has
`enabled=false` (required by the approved supervised gate), no lease,
expired cooldown, and no active supervisor; **six** old pending requests.
The five old running records have `activeSupervisor=null`. This entry
records commencement, **not** a final renewal count; the supervised
runner must reconcile durable receipts after each batch. The PR #286
branch is NOT used for renewals and no held SKU has been collected.

Further read-only AI-assisted classification of the 795 originally
uncertain wider held mappings found **four** additional exact
canonical-EAN/Tesco-GTIN, source-page/receipt/pack-supported identities,
in `docs/tesco-hold-reentry-inference-addendum-20261101.jsonl`.
Two tempting barcode matches (a Gillette Sensitive/Classic description
and a Piccobella cherry-tomato variety) remain uncertain pending
material equivalence evidence. Strict independent source/validator
preflight was applied to all 16 uncertain EAN-matched records and
none of the material legacy conflicts was waived. **Total unsigned held
review queue is now 93** (33 dual-peer prospective genuine triples,
60 additional Tesco-only/two-retailer opportunities). Authenticated
review, PR merge, migration and separate held collection authorisation
are STILL required. Exact approval/deploy process prepared in
`docs/tesco-authenticated-reviewer-production-runbook-20261101.md`.

## PROPOSED, NOT DEPLOYED: PR #286 authenticated identity approval and 89-candidate production queue — 1 November 2026

Owner authorised **one authenticated, accountable privileged human reviewer**
instead of the previous **two arbitrary reviewer-name strings**. Proposed
Supabase migration now derives `reviewer_id` from the verified Auth JWT
(`auth.uid()`) and checks the **server-controlled**
`app_metadata.tesco_reentry_reviewer=true` permission; reviewer insert
through an Auth-verified API only. Collector's service role has SELECT
but no INSERT authority on the approval ledger. No two-name identities
remain. New PGlite regressions demonstrate forged reviewer UUIDs are
overridden and non-reviewer, anonymous and service-role approval writes
are rejected. This is a proposed schema change, **not a production change**.

Owner also authorised non-dual-peer **only where stronger positive exact
identity evidence supports them**. New gate keeps hashed source/one-to-one
SKU/successful receipt, exact brand/pack/barcode/variant, stable peer
evidence, live page revalidation and reviewed-only two lexical false-negative
exceptions. For one fresh peer require matching canonical, source, peer
brand/name and pack; for zero fresh peers require a canonical-to-source
barcode match. Contradictory retailer variant/pack, material legacy conflict
or no exact evidence remains held.

Fresh read-only source/peer preflight of all 139 independently supported
identities (61 priority plus 78 wider): **89** evidence-supported mappings
form a product-level **unsigned** queue in
`docs/tesco-hold-reentry-production-queue-20261101.jsonl`: **33** already
peer-verified dual-retailer candidates (up to 33 genuine triples),
**51** additional one-peer and **5** barcode-confirmed zero-peer candidates
(up to 56 more Tesco prices, zero immediate additional triples). At most
**89 additional fresh Tesco prices** if all become available and pass live
checks; **17** source pages were previously unpriced/unavailable.
**50** of 139 are excluded for insufficient independent exact evidence,
material legacy conflict or unresolved peer equivalence. AI review is not
an authenticated privileged approval: **zero signed review rows, zero new
trusted Tesco prices**. Current trusted baseline remains the last
verified **323**; a fresh 1 November read-only query confirms **323**.

Separate **ordinary non-held expansion** eligibility under the *existing*
collector predicate is **57** unique one-to-one mapped products
(23 with one fresh peer, 34 with none, zero dual-peer). Of these,
**12** have a retained exact source page and **two** pass the stronger
independent source identity check (SKUs `282485161`, `297708302`).
**55** are selector-eligible but not independently source-verified:
do not count them as secured trusted price recoveries. Product-level
read-only audit: `docs/tesco-nonheld-expansion-preflight-20261101.jsonl`.
Future expansion request pool is **up to 146** (89 held contingent on
authenticated approval, 57 ordinary), of which **91** are independently
source-supported. Expected genuine new triples remain **at most 33**.
Read-only renewal check: **303/323 existing Tesco prices** are already
eligible for proactive 4-day supervised renewal; earliest seven-day
expiry **3 November** (57 expire 3 Nov, 246 on 4 Nov,
20 on 7 Nov UTC). This no-production-write task did **not** renew
them. Prioritise the normal authorised renewal lane at the next
production operations window.

The 980 held mapping audit is persisted and reconciled (78 verified,
107 rejected, 795 uncertain); the original 183 cohort is 61 verified,
73 rejected, 49 uncertain. Combined counts: **139 evidence-supported**,
**180 rejected**, **844 uncertain**. No production mappings, ledgers,
holds or prices changed. Deployment requires PR merge/review, separate
approved Supabase SQL migration, selected human Auth app-metadata privilege,
fresh per-product immutable snapshot signed through Auth API, pinning the
reviewed Node24 Work collector/SQL bridge, and **separate supervised
collection authorisation**. Existing AWS ECR/ECS image workflow ships
website code only and does **not** run this migration or the Work collector.
See `docs/tesco-audited-hold-reentry.md`.

## PROPOSED (NOT DEPLOYED): Tesco recovery audit reconciliation and PR #286 hardening — 31 October 2026

Recovered and persisted read-only identity evidence for all additional **980**
held unique-SKU mappings (521 with exactly one fresh retailer peer, 459 with
none). Including the original dual-peer 183, the live held/unique inventory
reconciles to **1,163**. The earlier 1,129 baseline differs by 34.
New independent AI-assisted adjudication: **78 identity-supported**, **107
explicit barcode/pack-count mismatches**, **795 uncertain**; all 980 product
records have retained Tesco source page IDs/body hashes, previous identity
outcomes, historical receipt/price counts and fresh peer context where present.
The new 78 have **69 single-peer / nine zero-peer** mappings and cannot re-enter
through the unchanged **two-peer** PR #286 identity gate. The previous 76
was a provisional, unsaved estimate superseded by this product-level report,
not 76 additional approvals. Owner-visible artifacts hold the full audit,
78 candidates and 73 original mapping-correction proposals; repo stores the
compact 78 candidate manifest under `docs/`.

Decimal and counted-pack identity parsing repairs (1.5L/1,5L, 7 vs 4 sticks,
4 vs 21 dental sticks, 1 vs 4x18g) preserve fail-closed pack/variant guards.
The original 61 dual-peer verified identities now yield 36 that pass the
strict source identity gate, 34 of them commercially comparable. The single
new Dr Oetker 3x12g gate match still has unallowlisted legacy validator
`brandConflict`/`measureConflict`, so **33** remains the reviewed
production candidate ceiling absent a separately approved validator
investigation. Latest local PGlite collector suites: **95/95 passed**;
TypeScript and ESLint passed after earlier edits. **Not deployed or collected.**

PR #286's two-person control currently checks **two different reviewer-name
strings**, not two authenticated principals. Treat this as a blocking
security finding. Proposed narrow repair uses existing authenticated
Supabase reviewer identities and a restricted evidence-bound batch RPC,
with distinct verified principal IDs and no collector approval ability.
Alternative single accountable authenticated approval is a policy change
that requires explicit owner authorisation; current two-person guard stays.
Release requires reviewed PR, separate schema/approval-mechanism deployment,
signed immutable evidence, fresh supervised Work collector verification and
guarded finalisation. AWS ECR/ECS deploy workflow is for website services,
not the SQL migration or standalone Work supervised collector. Existing
trusted Tesco baseline **323**; new trusted prices **0** as of this audit.

## PROPOSED (NOT DEPLOYED): full held-mapping AI review and narrow collection repair — 31 October 2026

Completed a read-only, individual evidence-supported assessment of **all 183**
held, unique Tesco SKU mappings with two fresh retailer peers, including the
original 23 hypotheses. **61 verified Tesco identities**, **73 rejected
genuine mismatches**, **49 uncertain**. Initial 23: **20 / 1 / 2**. Of 61,
**51** have genuinely equivalent Dunnes/SuperValu peers; five known peer
mismatches and five unresolved peers are excluded from triple estimates.
The per-product audit is `tesco-183-identity-review-2026-10-31-v2.jsonl`
(separate evidence artifact, not deployed to the repository). Each row
contains mapping/product identity, retained page hash and parsed identity,
historical observations, peer details, validator history, judgment and
rationale. These AI-assisted decisions are **not** signed human approvals.

Preflight on the proposed PR #286 exact-source/live gate: **35 verified
identities pass** (of which **33** have genuine comparable peers, the
other two stay pending peer-equivalence review); the
unchanged lexical validator accepts only nine of those 33. Feature branch
therefore adds a narrow *audited-reviewed-candidate-only* exception for
the two lexical-only false-negative reasons (generic canonical identity and
measure exactness), conditional on the stronger independent identity guard.
All genuine identity conflicts, changed source/peer snapshots, old holds,
six unresolved requests, shared SKU, lease/pacing/cooldown/circuit breakers
and guarded one-use finalisation stay protected. No production write,
schema deployment, held collection or new trusted price was made.
Human review, approval/deployment and a separately authorised bounded
collection run remain material prerequisites.

## PROPOSED (NOT DEPLOYED): audited Tesco hold re-entry — 31 October 2026

Feature branch `feat/tesco-audited-hold-reentry` adds a review-only operator
workflow, independently approved evidence ledger, one-time hold-re-entry
candidate selection and live identity revalidation to the existing supervised
collector, with no changes to fetcher/SQL bridge/guarded finaliser. No
production mapping, hold, price, collection gate or evidence rows were edited.
Approval/deployment and collection remain separate decisions. See
`docs/tesco-audited-hold-reentry.md`.

Read-only production snapshot: **183 held unique-SKU Tesco products** lack a
fresh Tesco price but have fresh Dunnes + SuperValu peers; **143** have historic
successful Tesco receipts, **180** a retained parsed product-page source,
**142** both and no recent/pending attempt; **40** lack historic success,
**3** lack a parsed source, **1** has a pending attempt. These overlap
categories; they are not independently approved identity matches.
The feature branch's read-only, AI-review triage ran across all 183 rows:
**23 likely-exact hypotheses, 109 conflict signals, 51 needs-evidence**.
These are intentionally non-binding rankings; no row has passed the new
two-person audited approval gate.
No evidence-bound, two-person review approval is being inserted into production
by this PR. Baseline protection remains 323 fresh Tesco observations after
20 supervised renewals on 31 October; no held collection initiated.
## IMPLEMENTATION (branch only; NOT deployed): lightweight stateless Bedrock agent PoC — 1 November 2026

A lightweight, stateless, Bedrock-powered shopping-agent proof of concept that
lives ALONGSIDE the Eve runtime (does NOT replace it). On branch
`feat/lightweight-agent-poc`. No production change, no infra/Eve/collector edits,
no deploy. Verified locally: 22 new vitest tests pass, `npm run lint` clean
(0 errors / 22 warnings baseline), `tsc --noEmit` 0 errors. Full build + deploy
NOT run.

WHAT IT IS: a single App-Router SSE route `POST /api/agent/chat`
(`runtime='nodejs'`) that emits the SAME AI SDK UIMessage stream the frontend
already consumes via `toUIMessageStreamResponse()`. It REUSES existing shopping
logic (no business-logic rewrites): `resolveCatalogueProduct` → `get_current_price`;
`groundHouseholdShop` + the exact batch-resolution query from
`agent/tools/present_household_shop.ts` → `present_household_shop`;
`compareBasketStores` → `compare_shop_stores`; epicure `getSubstitutes` +
`groundIngredient` + dietary screen → `find_substitutes`. All new code is under
`src/lib/agent/` (model, tools, context, limits, safeguards, supabase), the new
route, a new Supabase migration, and tests. `agent/**`, the Tesco/Dunnes/SuperValu
collectors and `infra/**` are UNTOUCHED.

UIMessage `dynamic-tool` CONTRACT: `present_household_shop` is defined with the
AI SDK `dynamicTool(...)` and returns exactly `{ kind:'household_shop', shop }`.
A dynamic tool streams as `tool-input-available`/`tool-output-available` chunks
with `dynamic:true`, which the client (`useChat`/`readUIMessageStream`)
reconstructs into a `message.parts` entry of
`{ type:'dynamic-tool', toolName:'present_household_shop',
state:'output-available', output:{ kind:'household_shop', shop } }` — the exact
part the frontend renders. The route test asserts this at the reconstructed-part
layer (not the raw wire), the layer the UI actually reads.

STATELESS + SAFEGUARDS (atomic, fail-closed): no per-session/in-process state —
all durable state is in Supabase, so ≥2 ECS tasks with no sticky routing enforce
identical limits. New migration
`supabase/migrations/20261101120000_agent_poc_safeguards.sql` adds
`agent_conversations`, `agent_turns` (token counts/outcomes only — NO prompt
text), `agent_guest_limits`, `agent_bedrock_spend_ledger` +
`agent_bedrock_spend_reservations`, an `agent_usage_daily` view, and six
`security definer` plpgsql RPCs that are atomic via `SELECT ... FOR UPDATE` /
`UPDATE ... RETURNING`: `agent_guest_rate_check` (≤10/hour, ≤30/day,
≤1 concurrent lock with 5-min stale auto-release, ≤15/conversation),
`agent_guest_release`, `agent_conversation_ensure`,
`agent_bedrock_spend_reserve` ($10/day UTC ceiling, reserve BEFORE the model
call), `agent_bedrock_spend_settle` (reconcile to actuals, idempotent),
`agent_turn_record`. Every safeguard wrapper FAILS CLOSED: any RPC error/throw
rejects the turn with a customer-friendly streamed assistant message and no model
call. Client IP (`x-forwarded-for` first hop) is a SECONDARY log/metric signal
only, never a hard block. Guest identity is a signed `sm_guest` HMAC cookie
(`AGENT_GUEST_COOKIE_SECRET`, falls back to `MAGIC_LINK_SECRET`); signed-in
callers use the existing `sm_session` cookie via `verifySessionToken`.

SUPABASE CLIENTS: catalogue/price reads go through the SHARED read-only-guarded
`agentSupabase` (stays read-only under APP_ENV=preview / SUPABASE_READ_ONLY=true,
preserving price truth). The PoC's OWN safeguard tables use a SEPARATE raw
service-role client so conversations/usage/limits stay writable even in preview.

MODEL: `src/lib/agent/model.ts` copies `agent/agent.ts` resolveModel() exactly
(Bedrock default `eu.anthropic.claude-sonnet-4-6` via the ECS task-role
`credentialProvider`; `anthropic` one-flag rollback) under the same env contract
(`AGENT_MODEL_PROVIDER`/`AGENT_MODEL_ID`/`AGENT_ANTHROPIC_MODEL`). Per-turn caps
in `limits.ts`: `MAX_OUTPUT_TOKENS=2000`, `MAX_STEPS=5` (`stepCountIs`), 60s
AbortSignal wall-clock, input trimmed to ~24k chars. The same Bedrock account
gate from the Eve-agent entry still applies (Anthropic use-case form) before the
bedrock provider can be invoked in prod.

TESTS (`src/lib/agent/__tests__/`, run with
`npx vitest run src/lib/agent/__tests__`): safeguards decision/fail-closed +
guest-cookie signing (18); present_household_shop output validates against
`householdShopToolOutputSchema` with the catalogue client mocked (1); route
dry-run with a MOCKED `MockLanguageModelV4` (no Bedrock/AWS) asserting a
reconstructed `dynamic-tool` part, reserve+settle called, and a blocked guest
getting the friendly message with NO model call (3).

## IMPLEMENTATION (preview-validated; NOT deployed): restore Eve agent + Bedrock — 31 October 2026

Fixes the broken customer-facing agent and migrates model access to Amazon
Bedrock. On branch `fix/eve-agent-bedrock`; validated in an isolated preview ECS
task. NO production change; awaiting approval to deploy. Tesco/Dunnes/SuperValu
pipelines untouched. Full plan + results: `docs/eve-agent-bedrock-migration.md`.

PREVIEW VALIDATION (isolated one-off ECS task, branch image, dedicated preview
task role w/ least-priv Bedrock): transport fix CONFIRMED (turns reach the model;
no more `world-local`/`fetch failed`); Bedrock SigV4 via task role CONFIRMED (no
credential error; requests reach bedrock-runtime converse-stream with full prompt
+ tools); a full 3-turn customer conversation COMPLETED end-to-end with REAL
Supermarket.ie data (real butter prices across 3 retailers; milk/bread/eggs
comparison that refused a single-cheapest on incomplete coverage and separated
promo flags from confirmed savings; present_household_shop bolognese list, 6
lines €9.42) — proven via the Anthropic rollback path, which exercises the
identical transport/tools/data. Preview resources removed after.

BLOCKER (account-level, NOT code/IAM): Bedrock returns ResourceNotFoundException
"Model use case details have not been submitted for this account" for ALL
Anthropic models (Sonnet 4.5/4.6, Haiku 4.5) in acct 611622961299. The one-time
Bedrock Anthropic use-case form (console → Model access) must be submitted by the
account owner before any Anthropic model can be invoked. So the first prod
rollout defaults AGENT_MODEL_PROVIDER=anthropic (works now); flip to bedrock
(env-only apply) after the form clears. The earlier admin Converse "Pong!" slipped
through before the gate propagated.

ROOT CAUSE (verified against the compiled Eve runtime, not assumed): Eve's
`configureProductionNitroRoutes` registers the IN-PROCESS turn-queue handler
ONLY when `experimental.workflow.world` is defined. `agent/agent.ts` declared no
workflow world, so no direct handler was registered and every turn fell back to
the `world-local` HTTP self-delivery to `/flow`. An isolated two-process probe
(Next :3000 + Eve Nitro :4274, same image) confirmed `/flow` is served by
NEITHER port (both 404), so the HTTP delivery can never succeed → every turn
died with `TypeError: fetch failed`, 0 completed turns.

FIX (code, `agent/agent.ts`): (1) set `experimental: { workflow: { world:
'local' } }` so the production build registers the in-process handler and turns
run in-process (no HTTP self-hop). Durable household state lives in Supabase
(rebuilt per turn), not the workflow store, so this is correct across multiple
ECS tasks for the stateless request→turn→response flow. (2) Model is now
configurable: `AGENT_MODEL_PROVIDER` (`bedrock` default | `anthropic`),
`AGENT_MODEL_ID` (default `eu.anthropic.claude-sonnet-4-6`), with Anthropic kept
as a one-env-flag rollback. (3) `modelContextWindowTokens: 200000` supplied
because a direct Bedrock model has no AI-Gateway window metadata (Eve build
errors without it). Added dep `@ai-sdk/amazon-bedrock@5.0.130` (its
`@ai-sdk/provider` is 4.x, matching `ai@7.0.66`/`@ai-sdk/anthropic@4.0.38`).

GATE (green): 742 tests, 16 behavioural, lint 0 errors/22 warnings, 3
typechecks, `eve build` OK.

IAM (required for prod, least-privilege): task role `smie-prod-task` currently
has NO Bedrock permission (only inline `smie-prod-task-sqs-produce`). Prod needs
`bedrock:InvokeModel`+`bedrock:InvokeModelWithResponseStream` scoped to the EU
Claude inference profile + the foundation model(s) it routes to.

RELIABILITY NOTE (requirement): `world-local` keeps only in-flight turn state
locally and ephemerally per task; a turn interrupted by a task restart is lost
(user retries) and there is no cross-task workflow resumption. Acceptable for a
chat turn; the durable-world upgrade path (shared Supabase/SQS-backed world) is
documented for future scale.

## DIAGNOSIS: customer-facing Eve agent broken on AWS — `world-local` workflow transport self-delivery fails (NOT Anthropic credits) — 30 October 2026

Read-only investigation (code read + CloudWatch `/ecs/smie-prod` + read-only
one-off ECS probe tasks; no production change). The homepage/shopping agent has
produced NO successful turn since the AWS cutover window (~25 Oct). The agent is
the **Eve** framework (`eve@0.39.0`, AI SDK `ai@7`), `agent/agent.ts` previously
`model: anthropic('claude-sonnet-5')` via `@ai-sdk/anthropic` + `ANTHROPIC_API_KEY`
(no Bedrock). Container runs TWO processes: Next on `0.0.0.0:3000` (ALB) and Eve
Nitro on `127.0.0.1:4274`.

RULED OUT WITH EVIDENCE — NOT credits/key/model/networking: a one-off ECS task
(live `smie-prod:12` task def, same subnets/SG, real injected key) called
`api.anthropic.com` → **HTTP 200** with `model: claude-sonnet-5` and real usage.
Key well-formed; SG allows all egress; subnets public; `localhost`→127.0.0.1.
Site healthy (200, 2/2). See the IMPLEMENTATION entry above for the confirmed
root cause and fix.

## INVESTIGATION: Tesco expansion campaign post-mortem + renewal readiness — 28 October 2026

Read-only investigation (SELECT-only against prod Supabase via the service key
from Secrets Manager; no mutation, no collection, no schedule change, no mapping
edit). Figures from uncapped, paginated reads.

CAMPAIGN (5 expansion runs, 28 Oct 07:07–09:41 UTC): 421 requests, 246 trusted
prices recovered (success receipts 51+70+62+60+3). Runs 1–4 completed 100 each;
run 5 `5394fe7b-1b75-41dd-9891-fb3c4d27eade` stopped after 21 on
`identity_quarantine_rate_exceeded` (13/21 = 62% quarantine, >60% after ≥20). All
five runs reconcile clean: reserved=completed, **0 pending**, activeSupervisor
null, leases expired. No new unresolved requests created; the 6 historical pending
+ orphaned `a502af52` run from the §2 runbook are untouched and preserved. A later
`6fef1810` run (28 Oct 19:36) stopped on `identity_hold_rate_exceeded` (7 holds /
17) — same tail-of-cohort pattern, not in the 421 campaign.

RELIABILITY TREND (accept% / quarantine%): run1 51/15, run2 70/14, run3 62/6,
run4 60/24, run5 14/62. Acceptance is STABLE across runs 1–4 (no monotonic
decline); run 5 is a LOCALISED low-quality cluster at the overlap-poor tail, not
gradual degradation. The breaker worked as intended.

RUN-5 QUARANTINES (13, all reason `candidate does not establish full exact
canonical identity`; all product-confined: clean ok page, requested SKU found,
unique SKU, no price written — none indicate access/systemic problems). Root
cause is mostly STORED-CANONICAL-METADATA deficiency, not a live mismatch:
- Canonical too generic / missing brand / typo / extra word (mapping likely
  correct, name can't PROVE identity): 250220748 Clonakilty "Chubb"→"Chub";
  250830769 "Strong White Bread Flour"→Odlums 2Kg; 252408242 extra "Chunky";
  252681688 "Regular"→"In Tomato Sauce"; 253225519 Dentastix phrasing;
  283197863 missing "John West"; 305432039 Jumbone phrasing; 320559610 "Floor".
- Genuine product mismatch (mapping suspect): 304126185 "Beer Battered Chips"→
  live Donegal Catch Beer Battered COD; 315955603 "Green Sliced Jalapeños"→live
  Green Isle Sliced GREEN BEANS; 318184067 Colgate "Bluey 3+Years"→live "Total
  Active Prevention 7-12 Years"; and measure/pack mismatches 277662327 (7 pack
  Thickcut vs 10 Cap Unsmoked), 313599590 (12 pack vs 40x85g). The quarantine
  (durable hold, no price) is the correct outcome for all 13.

ELIGIBILITY (uncapped, mirrors selectSupervisedCandidates gates): 2,461 tesco
mappings. Expansion universe (resolved+proven+canonical URL+no fresh price) =
1,077 unique URLs, of which: **71 non-shared ELIGIBLE now**, 92 shared-SKU
deferred, 40 pending/historical-failure held, 874 identity-flagged held (durable
holds from prior rejections/quarantines — correctly protected). The <24h cooldown
is NOT the limiter (durable view = 71). CRUCIALLY all 71 remaining eligible have
**overlap=0** (no Dunnes/SuperValu peer) — the overlap-desc ordering already
consumed every high-overlap candidate, so further expansion adds Tesco-ONLY
coverage, not new three-retailer triples.

COMMERCIAL OUTCOME: current fresh Tesco = 323; **170 genuine three-retailer
triples** (tesco+supervalu+dunnes), 147 tesco+1, 6 tesco-only. The campaign
materially grew triples.

RENEWAL (7-day trusted window; DUE at ≥4 days old): renewalDue right now = **0**
(all 323 fresh prices are <4 days old — recovered today). Soonest expiry
2026-11-01T~20:00Z, latest 2026-11-04T~09:40Z. So the renewal window opens
~1 Nov; the first meaningful renewal tranche is ~1–4 Nov. Renewing is
append-only and idempotent: `--mode renewal` selects `observed_at ≤ now-4d`,
orders oldest-first, re-asserts the fresh-observation `duePredicate` under lock
at finalisation (a price refreshed since selection raises `observation_changed`),
and honours all historical holds via the same `held` predicate — so renewing the
246 just-recovered prices is safe and will not double-write or regress holds.
Renewal shares the identical safeguards (exact identity, snapshot assertion,
pacing, lease/cooldown, idempotency, circuit breakers).

RECOMMENDATIONS (evidence-based; NOT auto-applied; breakers NOT changed):
1. Fix the stored CANONICAL NAMES for the ~8 metadata-deficient quarantines
   (add brand/size, remove stray words) — a data-quality edit, reviewed
   separately; would convert several future quarantines into accepts WITHOUT
   weakening validation. The ~5 genuine mismatches need mapping review, not a
   name fix.
2. Expansion is near exhaustion for triple-building: the 71 remaining are all
   overlap=0. Prioritise RENEWAL from ~1 Nov to RETAIN the 170 triples +246
   prices over chasing low-value expansion. Consider an optional
   overlap-threshold filter so expansion batches skip overlap=0 candidates when
   the commercial goal is triples (selection-only, no mapping/validation change).
3. Implement the §3 renewal-continuity report/alert so the ~1 Nov window is not
   missed (the original lapse cause).
## DIAGNOSIS: Dunnes schedule DISABLED → triples collapsed to 0; SuperValu degraded is catalogue-drift — 29 October 2026

Read-only investigation (EventBridge/ECS/SQS/CloudWatch + prod Supabase SELECTs;
no config change, no collection, no mutation). Confirms the Mon/Thu automation
runs on AWS, isolates two issues, and flags identifier/monitoring hygiene.

EXECUTION PATH (verified on AWS, NOT Vercel): EventBridge Scheduler
`smie-prod-{supervalu,dunnes}-scrape-trigger` → `smie-prod-scheduled` ECS Fargate
task (`scheduled-runner.ts`, CRON_JOB override) → calls the in-app
`/api/workers/<store>-scrape-trigger` route → enqueues SQS batches →
`smie-prod-sqs-consumer` processes them. Proven by the scheduled-runner log
(stream d5b8a52e invoking supervalu-scrape-trigger → run
vercel_supervalu_20261029052100) and the AWS scrape-watchdog flagging both
stores. SQS queues + DLQs all EMPTY (no stuck/dead-lettered work).

IDENTIFIER HYGIENE (requirement 7 — the labels are MISLEADING but harmless):
the `vercel_<store>_<ts>` run_id prefix is HARDCODED in the trigger routes
(`{dunnes,supervalu}-scrape-trigger/route.ts`, `store-scrape-trigger/route.ts`)
and `retrieval_method='vercel_direct_product_page'` /
`'vercel_queue_dunnes_api_resolved_first'` are hardcoded in
`supervalu-direct-worker-base.ts` and matched verbatim in
`branded-intersection.ts` + the `trusted_retailer_offers` provenance view. So a
run labelled `vercel_*` TODAY still executes on AWS. These legacy labels are load-
bearing in the provenance SQL (source mapping dunnes_direct/supervalu_direct), so
they CANNOT be blindly renamed — a rename needs a coordinated code+view change.
Recommend documenting this and, later, decoupling the provenance tag from the
"vercel" wording.

ISSUE 1 — DUNNES: no Monday 26 Oct run because the AWS schedule
`smie-prod-dunnes-scrape-trigger` is **DISABLED** (created 25 Oct 00:05, disabled
25 Oct 08:34; SuperValu enabled 25 Oct 08:55). This matches the 25 Oct decision
to hold Dunnes pending a matching-confidence fix after its canary returned
`no_confident_match`. The 22 Oct Dunnes run (`vercel_dunnes_20261022051036`,
281 inserted) predates the AWS schedules → it was the LAST legacy Vercel-cron run.
No Dunnes run has happened since. CRITICAL CONSEQUENCE: the 859 dunnes_direct
observations' newest is 22 Oct 05:20 — as of ~29 Oct 10:14 UTC they crossed the
7-day `trusted_retailer_offers` freshness cutoff, so **Dunnes trusted/live
coverage = 0** and **three-retailer triples dropped from 170 (28 Oct) to 0**
(latest_prices: tesco 323 / supervalu 1,252 / dunnes 0; 284 tesco+supervalu-only,
39 tesco-only, 0 triples). NOTE: "dunnes 859" is the RAW observation count; the
TRUSTED+fresh count is 0. No Dunnes matching fix has landed since (git log clean
on dunnes/store-refresh paths), so re-enabling or a catch-up reproduces the same
`no_confident_remap` rejections.

ISSUE 2 — SUPERVALU degraded (NOT an AWS regression): every scheduled_full
finishes `degraded` at ~73–75% coverage vs an 85% threshold, back to September on
Vercel too. Latest run (vercel_supervalu_20261029052100) 266 failures =
142 `parsing|empty_product_state` (delisted/empty live pages) + 124
`matching|no_confident_remap` (can't confidently remap the fetched candidate),
both retryable=false. Low inserts (10 on Mon 26) are mostly because prices were
UNCHANGED (729), not failures. This is catalogue drift + matching strictness, not
infra — trusted-price protection correctly refuses low-confidence writes (0 bad
writes). Supervalu trusted coverage is healthy (1,252).

THURSDAY 29 OCT: SuperValu already RAN today (degraded, as above). Dunnes did NOT
and will NOT until its schedule is enabled. Trigger path verified working.

CATCH-UP (requirement 6 — appropriate but GATED, not initiated): a Dunnes
scheduled_full is the single highest-leverage action to restore triples (now 0).
But it is blocked by the same unfixed matching issue that disabled the schedule;
running it today would insert only the high-confidence subset (the 22 Oct run
inserted 281/1000 at 85.9% coverage, i.e. it DID write a large fresh set) and
would at minimum restore Dunnes freshness for those. Recommend: (a) land the
Dunnes matching-confidence fix first for best yield, OR (b) authorise a one-off
Dunnes scheduled_full now to re-establish freshness for the confidently-matched
cohort and restore triples, accepting reduced coverage. EITHER needs explicit
authorisation — NOT done here. No schedule config changed.

MONITORING GAP: no CloudWatch alarm for scrape staleness/degradation; detection
relies solely on the in-app `scrape-watchdog` cron (which DID flag both). Consider
an alarm or alert wired to watchdog output so a disabled/failing retailer surfaces
without manual inspection.
## OPERATION: authorised one-off Dunnes catch-up refresh — triples restored 0 → 162 — 29 October 2026

Authorised, supervised, manual one-off Dunnes `scheduled_full` refresh (≤1000) to
recover the trusted coverage lost when the EventBridge schedule stayed DISABLED
and the 22 Oct observations aged out of the 7-day window. Ran on the EXISTING AWS
path (no Vercel, no new method); the permanent schedule was NOT re-enabled or
changed.

EXECUTION (identical to the 22 Oct scheduled run): one-off `aws ecs run-task` of
the SAME `smie-prod-scheduled:3` task definition the EventBridge schedule uses,
with container override `CRON_JOB=dunnes-scrape-trigger`, same cluster
`smie-prod-cluster`, same subnets/SG/public-IP as the SuperValu schedule. The
task's `scheduled-runner` called `/api/workers/dunnes-scrape-trigger?limit=1000&
scope=scheduled_full` → enqueued 200 SQS batches of 5 to `dunnes-scrape-batches`
→ the `smie-prod-sqs-consumer` processed them. Task 5eef47ff, exit 0.

PREFLIGHT (all clear): task env DUNNES_VERCEL_WORKER_ENABLED=true,
DISABLE_RETAILER_COLLECTION=false, SUPABASE_READ_ONLY=false, QUEUE_BACKEND=sqs,
APP_ENV=production (Tesco flag false → untouched; SuperValu untouched). Consumer
ACTIVE 1/1 polling dunnes-scrape-batches; main+DLQ empty. No active Dunnes SCRAPE
run (one stale 22 Aug `discovery`-scope run holds no lock — selection is the
stateless `select_store_products_for_refresh` RPC — and its queue is empty, so no
conflict).

SAFEGUARDS (unchanged, verified in code): direct exact SKU/URL match else
`matchCandidate` with hard gates (size compat, no type/variant conflict) + score
≥0.55, canonical coverage ≥0.6, candidate coverage ≥0.5; below threshold →
`no_confident_match` FAILURE with no price write and NO remap; price + `dunnes_
direct` provenance + receipt written only on verified success via
`finalize_store_scrape_product`; idempotent via `scrape_product_receipts`
(`alreadyFinalized` skip). No unverified acceptance, no automatic remap.

OUTCOME (run `vercel_dunnes_20261029102250` /
7c667559-54cb-4590-a783-36ab6ffc98a7, status SUCCESS): attempted 1000, extracted/
verified 857, inserted 27 (genuine price changes), unchanged 830 (re-verified
fresh), failed 143, coverage 85.7% (threshold 75%, not breached). Failures =
96 `matching|no_confident_match` + 47 `parsing|no_search_results`, all
retryable=false → held, zero bad writes. RESTORED: Dunnes trusted/fresh coverage
0 → 857; **three-retailer triples 0 → 162**. latest_prices now dunnes 857 /
supervalu 1,252 / tesco 323. (The low insert count vs 22 Oct's 281 is expected —
most prices unchanged over the shorter gap; 857 were re-verified fresh.)

STILL OPEN (per authorisation — NOT done here): the permanent Mon/Thu Dunnes
EventBridge schedule remains DISABLED pending understanding the underlying
matching blocker (the ~96 no_confident_match per run is the long-standing ~14%
tail, not a new fault). A staleness ALERT so a disabled schedule can't silently
zero a retailer's coverage is proposed separately (see PR #279 diagnosis).

## OPERATION: durable schedule config + retailer-refresh alerting — 30 October 2026

Two operational hardening changes after the Dunnes re-enable; no scraper,
matching-confidence, rejection or provenance change.

TERRAFORM DRIFT RESOLVED (authoritative, no secrets committed): `enabled_schedules`
is now governed by the version-controlled DEFAULT of `var.enabled_schedules` in
`infra/terraform/variables.tf` (7 low-risk jobs + supervalu-scrape-trigger +
dunnes-scrape-trigger; Tesco pepesto-tesco-retrieve intentionally omitted). The
override was REMOVED from the gitignored `terraform.tfvars` so the committed
default governs — a future `terraform apply` from any tfvars keeps Dunnes +
SuperValu enabled and cannot silently disable a retailer (the 29-Oct failure
mode). `terraform.tfvars` holds no secrets (ARNs/config only) but is gitignored;
the schedule intent now lives in git regardless. VERIFIED: `tofu plan` shows NO
schedule changes and NO State flips from this (live state already matches); full
plan was drift-neutral before the alerting wiring was added.

RETAILER-REFRESH ALERTING IMPLEMENTED (reuses scrape-watchdog + Resend):
- `src/lib/retailer-health-alerts.ts` (pure, 14 unit tests) — typed issues with
  high/medium severity for: (1) MISSED scheduled run (no scheduled_full for the
  previous Mon/Thu 05:10 UTC slot within 26h grace, actively-scheduled stores
  only), (2) DEGRADED/FAILED STREAK (last 3 scheduled_full unhealthy) plus the
  existing stuck/failed/single-degraded checks, (3) COVERAGE low / expiring-24h /
  regression (from retailer_coverage_current + snapshots), (4) three-retailer
  COMPARISON low floor AND significant decline (≥10pp or ≥30% vs baseline). Tesco
  excluded from "missed" via SCHEDULED_RETAILERS.
- `src/app/api/cron/scrape-watchdog/route.ts` rewired to the pure function; now
  DELIVERS via Resend and returns channelConfigured + deliveryError so an
  unconfigured channel is explicit (never a silent no-send). Stale "Vercel logs"
  wording replaced with the AWS path.
- Terraform: SCRAPE_ALERT_EMAIL (`scrape_alert_email`) + SCHEDULED_RETAILERS
  (`scheduled_retailers`) wired into the worker task env; delivery uses the
  existing RESEND_API_KEY secret.

GATE: 704 tests (was 690; +14), lint 0 errors/22 warnings, behavioural 16, build
OK, tofu fmt/validate clean.

DELIVERY GAP FOUND: in prod the scheduled task has RESEND_API_KEY but
SCRAPE_ALERT_EMAIL was UNSET, so the watchdog's email branch was silently skipped
(log-only). The code now surfaces this as channelConfigured=false; full delivery
requires an OPERATOR to (a) set scrape_alert_email in the apply-time tfvars to the
ops recipient, and (b) deploy a new image containing this watchdog code, then
`terraform apply -var image_tag=<new>` (the plan replaces the scheduled +
sqs-consumer task defs to add the env vars and rolls every schedule's
task_definition_arn to the new revision — NO schedule State change). Not applied
here: the current worker image (df9f0c1-prod) predates this code, so an env-only
apply would deploy vars onto old code.

## OPERATION: Dunnes Mon/Thu EventBridge schedule RE-ENABLED — 29 October 2026

Authorised re-enable of `smie-prod-dunnes-scrape-trigger` after the one-off
catch-up succeeded on the identical AWS path. Only the schedule's STATE changed
(DISABLED → ENABLED); no scraper, matching, provenance, task def, networking or
SQS routing change.

VERIFIED IDENTICAL to the successful one-off run before enabling: task def
`smie-prod-scheduled:3` (FARGATE), cluster `smie-prod-cluster`, role
`smie-prod-scheduler`, subnets subnet-0ff02da22ebe91794 + subnet-07c3dc58ad255b5bc,
SG sg-0f382e9d266cbb4dc, AssignPublicIp ENABLED, container override
`CRON_JOB=dunnes-scrape-trigger`. Env on the task (DUNNES_VERCEL_WORKER_ENABLED=
true, DISABLE_RETAILER_COLLECTION=false, SUPABASE_READ_ONLY=false, QUEUE_BACKEND=
sqs, APP_ENV=production) and the SQS consumer polling `dunnes-scrape-batches` are
unchanged. Preflight: no active Dunnes scrape run (the lone 22-Aug
`discovery`-scope running row holds no lock), Dunnes queue+DLQ empty.

RESULT (verified): state ENABLED (LastModified 2026-10-29T10:38:06Z), cron
`cron(10 5 ? * MON,THU *)` UTC → **next run Mon 2 Nov 2026 05:10 UTC**, then Thu
5 Nov, continuing Mon/Thu. SuperValu schedule still ENABLED, Tesco
(`pepesto-tesco-retrieve`) still DISABLED — both UNAFFECTED. Continuity: the one-off
catch-up's 857 fresh Dunnes prices expire ~5 Nov; the 2 Nov run precedes that, so
coverage stays continuous.

IaC / DRIFT NOTE (action for whoever runs terraform): the schedule state is
Terraform-managed via `state = contains(var.enabled_schedules, key) ? ENABLED :
worker_schedule_state(DISABLED)`. `infra/terraform/terraform.tfvars` is
GITIGNORED (not version-controlled), so enablement state does not live in the
repo. I updated the LOCAL tfvars to add `dunnes-scrape-trigger` to
`enabled_schedules`, and set the LIVE state to ENABLED via
`aws scheduler update-schedule` so it is active now. A future `terraform apply`
run from any tfvars that does NOT include `dunnes-scrape-trigger` in
`enabled_schedules` would REVERT the schedule to DISABLED. The canonical tfvars
used for applies must include it to keep live state and IaC consistent.

The permanent re-enable does NOT resolve the underlying ~14% `no_confident_match`
matching tail (investigated separately); matching thresholds are unchanged.

## HOUSEKEEPING: Vercel decommissioned from CI/CD + repo; AWS is authoritative — 28 October 2026

Infrastructure/CI housekeeping (separate from Tesco collector work). No
production deploy or service restart; read-only AWS + GitHub verification only.

PRODUCTION ARCHITECTURE (verified live, read-only): AWS eu-west-1 account
611622961299. Website+Eve on ECS Fargate `smie-prod-svc` (2/2) on cluster
`smie-prod-cluster` behind ALB `smie-prod-alb` (active); SQS consumer
`smie-prod-sqs-consumer` (1/1); ECR repo `smie-prod`; `QUEUE_BACKEND=sqs` on both
services. `www.supermarket.ie` → ALB (HTTP/2 200, x-powered-by Next.js), apex →
301 via awselb/2.0; apex static IPs 166.117.14.195 / 166.117.236.132 (Global
Accelerator). No Vercel on the customer path or DNS. Authoritative reference now
in `docs/aws-production.md`.

RELEASE GATE (verified): the only required check on `main` is the GitHub Actions
**`validate`** job, enforced by the repository RULESET "Protect main" (id
22401766, active): squash-only merges, review-thread resolution, `validate`
required (integration_id 15368 = GitHub Actions), non-fast-forward + deletion
protection. Vercel is NOT a required check — the `vercel[bot]` "Account is
blocked" commit status is cosmetic and never gated merges. The ruleset was left
UNCHANGED (not weakened) — confirming this was an explicit task constraint.

REMOVED from the repo (demonstrably unused; no AWS/build impact): `vercel.json`
(Vercel-only deploy directives — `dub1` region + per-route maxDuration; not read
by the Docker/standalone build, irrelevant on ECS) and `public/vercel.svg`
(unused Next template asset). Stale "Vercel" comment in next.config.ts corrected;
`docs/vercel-independence.md` banner-marked HISTORICAL/superseded.

RETAINED (still wired — removal would be a behavioural change, not housekeeping):
`@vercel/queue` dependency + the `vercel` branch of the queue facade
(src/lib/queue/index.ts). Inert in production (only `await import()`-ed when
QUEUE_BACKEND=vercel; prod is sqs), kept as a code-level fallback. Flagged for
optional future removal with that branch.

AGENTS.md UPDATED: added an explicit "Production platform: AWS (Vercel is
decommissioned)" section; the old instruction to "verify Vercel production" now
says verify the AWS ECS/ALB services, and tells future sessions to ignore any
`vercel[bot]` status and treat `validate` as the sole production gate.

ACCOUNT-LEVEL CLEANUP STILL REQUIRED (manual — NOT possible from the repo or the
CI token): the `vercel[bot]` GitHub commit statuses + Deployment objects come
from the Vercel GitHub App integration still linked to this repo at the
`supermarket-ie` ACCOUNT level (the repo has NO webhooks; this is the App, not a
workflow). Stop it by EITHER (a) Vercel dashboard → project → Settings → Git →
Disconnect the GitHub repo (and optionally delete/pause the project), OR (b)
GitHub account Settings → Applications → Installed GitHub Apps → Vercel → remove
access to supermarket-ie/web. Until then the Vercel status is expected/harmless.
Neither CI nor the current token has the app-management / Vercel-dashboard access
to do this automatically.

VERIFICATION: neither AWS deploy workflow auto-deploys — `aws-ecr-deploy-image.yml`
is workflow_dispatch-only (gated on the `aws-prod` environment) and only pushes an
ECR image (ECS rollout is a separate manual `terraform apply`);
`aws-preview-build.yml` is build/validate-only. So this cleanup cannot trigger an
AWS deployment. Full CI gate re-run green after the changes (see this PR).

## TUNING: ordinary-hold consecutive breaker raised 3 → 5 — 17 October 2026

Supervised campaign f3df7f34-2484-472c-b9a1-925bbfeb892b stopped after 19 requests
on `identity_hold_consecutive_exceeded` (8 accepted trusted prices, 7 ordinary
holds, 4 quarantines, 0 new unresolved; the three final holds were ordinary
formulation / brand-own-label / formulation conflicts). The preceding 71-request
run stopped on the SAME three-consecutive threshold despite accepting 49 trusted
prices. Ordinary attribute holds cluster naturally in the catalogue, so a limit of
3 was throttling otherwise-safe throughput. Fresh Tesco coverage is 77; 509
unique-SKU candidates remain eligible.

CHANGE (focused, one constant): `MAX_CONSECUTIVE_HOLDS` 3 → 5 in
tesco-identity-disposition.ts. Everything else UNCHANGED:
- Ordinary-hold RATE breaker retained: >40% after >=10 attempts
  (`identity_hold_rate_exceeded`).
- Separate quarantine breakers retained: 8 consecutive / >60% after 20 attempts
  (`identity_quarantine_consecutive_exceeded`/`_rate_exceeded`), own axis.
- All identity acceptance checks, mapping-snapshot assertion (pre-request AND at
  checkpoint, incl. the quarantine_continue re-assert), shared-SKU exclusions,
  durable holds (no price for a held product), pacing, cooldowns, leases,
  idempotency and systemic hard-stops preserved. No rejected product is converted
  to an accepted observation. Identity verification is NOT weakened; only the
  tolerance for short isolated clusters of ordinary holds increases.

Counters (consecutiveHolds/totalHolds/attempts) remain persisted in
scrape_runs.error_summary and re-seeded on resume, so interruption/resume cannot
reset or bypass the breaker; an acceptance still resets the consecutive counter.

TESTS 690 pass (65 files; +4 net): disposition unit breaker now proves 3 and 4
consecutive CONTINUE and 5 STOPS, consecutive-takes-precedence and
quarantine-independence updated to the new threshold; supervised PGlite tests add
"tolerates 3 consecutive" + "tolerates 4 consecutive" (complete), "trips after 5
holds" (stops at the 5th), rate breaker still trips, resume keeps counters durable;
campaign tests add a CONSECUTIVE-threshold stop and a RATE-threshold stop each
reported distinctly (stoppedSystemic=true, quarantinedProducts=0), distinct from an
identity_validation_anomaly or quarantine stop. typecheck:tesco-supervised/
discovery/branded clean; lint 0 errors/22 warnings; behavioural 16; Next build
(CI=true) OK. docs/tesco-recovery-plan.md updated (new breaker section + date). No
live Tesco collection run; no AWS Tesco schedule enabled.

MERGED: PR #276, squash-merged to main as
**815355cbb53cb418c3a2db26e972b1627c7e10b9** — green CI (validate) + verified no
active supervised session (0 of 5 running tesco runs with activeSupervisor; 0
active egress leases). Post-merge CI on main green. The production-approved
collector now uses MAX_CONSECUTIVE_HOLDS=5; all other protections unchanged.

## FIX: quarantine_continue re-asserts mapping/acquisition snapshot at checkpoint — 17 October 2026

Narrow correction to the merged quarantine-and-continue (PR #273). BUG: in
tesco-supervised-collection.ts the final checkpoint re-asserted the mapping +
acquisition snapshot only when `accepted` —
`accepted ? assertSnapshot(target) + assertAcquisition(target, runId) : ''`. For a
`quarantine_continue` disposition this skipped the independent re-check, so the
underlying mapping or acquisition evidence could change AFTER reservation but
BEFORE checkpoint without being detected; a quarantine decision could be committed
against stale evidence.

FIX (one line, reuses the proven accept-path guard): the checkpoint condition is
now `accepted || isQuarantine ?`. If the mapping/acquisition snapshot changed since
reservation, assertSnapshot/assertAcquisition raise
`mapping_changed`/`acquisition_or_peer_changed`, abort the atomic checkpoint DO
block, and leave the reservation row `pending` → the request is INTERRUPTED and
fully reconcilable, never continued on stale state. No new quarantine-specific
assertion was needed. Behaviour preserved exactly for accepted prices (already
asserted), ordinary holds, transport stops and lost acknowledgements (still not
asserted, as before). `isQuarantine` is in scope well before the checkpoint.

TESTS 686 pass (65 files; +1): new PGlite integration test "STOPS (reconcilable)
if the mapping snapshot changes after reservation, before a quarantine checkpoint"
— seeds a SINGLE Heinz-type quarantine candidate, mutates store_product_name
mid-fetch, and asserts result=interrupted, the Heinz page row stays `pending`, the
Heinz URL is in `unresolved`, 0 tesco_direct observations, and resume returns
`unresolved_attempts`. typecheck:tesco-supervised/discovery/branded clean; lint 0
errors/22 warnings (baseline); behavioural 16 pass; Next build (CI=true) OK.

MERGED: PR #274 squash-merged after green CI (validate) and a verified no-active-
supervised-session check (0 of 5 running tesco runs have activeSupervisor; 0 active
egress leases on gate workspace-supervised-20260929). New main SHA
**98454ec8dd70b55f67086026a06a5b6dabac25a8**; post-merge CI on main green. Vercel
commit-status shows "Account is blocked" — expected/known post-migration state
(production serves from AWS ECS Fargate; Vercel no longer gates), NOT a regression
from this change. No live Tesco collection run; no AWS Tesco schedule enabled.

FOLLOW-UP (PR #275): the new integration test as first merged seeded TWO products;
with both expansion-eligible and no peers the batch ordering was a UUID-`id` tie,
so when the clean product sorted first it was accepted (1 observation) BEFORE the
Heinz checkpoint interrupted — a latent flake that failed `validate` on #275. Fixed
by seeding ONLY the Heinz candidate so the batch is deterministic (the interrupt
path is unchanged; the second product proved nothing). Verified stable over
repeated runs. The code fix itself was always correct; only the test was
non-deterministic.

## FEATURE: product quarantine-and-continue (Heinz case) — 26 October 2026

A 1000-request campaign terminated after 6 requests on one product: Tesco SKU
264880549, canonical "Heinz By Nature Chicken Dinner 7+ Months 200g" vs live
"Heinz Sunday Chicken Dinner Baby Food Jar 200g" → reason "candidate does not
establish full exact canonical identity". Investigation (read-only, prod) confirmed
PRODUCT-CONFINED: outcome=ok, http 200, final_url==requested (no redirect), body
hash present (clean parse), identity SKU==requested SKU (found+corroborated), SKU
group size=1 (not shared), single ambiguous reason, NO new tesco_direct observation
(hold worked). A genuinely different product, correctly rejected — but it should
not kill the campaign.

Narrow quarantine-and-continue: new disposition `quarantine_continue`
(tesco-identity-disposition.ts) returned ONLY when productFound && no
materialDuplicateConflict && EVERY effective reason is in the narrow
QUARANTINE_REASONS set (currently just the ambiguous-canonical reason; disjoint
from CONTINUE and STOP). NOT a blanket allow-list: mixed/systemic/unknown reasons,
product-not-found, or a material duplicate-canonical conflict all remain
fail-closed STOP. The quarantined product is durably checkpointed/held (outcome=ok,
identity_results reasons, detail.quarantined=true) with NO price observation; the
batch continues.

SEPARATE quarantine breaker (req 5): own axis
(consecutiveQuarantines/totalQuarantines, persisted in run state, reset on accept);
thresholds 8 consecutive / >60% after 20 attempts — more tolerant than the ordinary
hold breaker (3 / >40% after 10) but bounded; trips →
identity_quarantine_consecutive_exceeded/_rate_exceeded. Independent of the hold
breaker.

Campaign report upgraded (req 6): per-run inserted/held/quarantined + totals
acceptedPrices/ordinaryHolds/quarantinedProducts/excludedSharedSkuGroups(+mappings)/
stoppedSystemic/ACTUAL remainingEligible via new countEligibleCandidates() (not
capped at 100)/unresolvedRequests.

Preserved unchanged: exact acceptance (accept iff found && reasons.length==0), all
historical holds, leases, cooldowns, pacing, idempotency, lost-ack→interrupted
(continue only after a durably-acknowledged checkpoint), access-block/429 stops,
URL uniqueness, shared-SKU pre-filter, material duplicate-canonical hard stop.

TESTS 685 pass (65 files; +14): classifier quarantine + disjoint + separate breaker
units; Heinz integration (durably held, never accepted, next requested); quarantine
breaker (8) distinct from hold breaker; systemic+ambiguous still hard-stops;
campaign quarantines Heinz without terminating + reports separately; stoppedSystemic
flagged. typecheck/lint 0 err/behavioural/build green. Focused PR; merge on green CI
+ no active Work session.

## FEATURE: large-tranche Tesco recovery campaign — 26 October 2026

Enables a ChatGPT Work supervised campaign to process the full eligible Tesco
cohort (hundreds of products) without stopping for known catalogue conflicts or
re-approval per batch. No live Tesco collection run as part of this work; no AWS
Tesco schedule enabled.

Pieces (all additive; collection semantics unchanged):
- selectSupervisedCandidates gains `excludeSharedSku` — defers any product whose
  SKU is mapped by >1 canonical product (incl. synonyms), applied in the eligible
  CTE BEFORE the limit (+ JS belt-and-braces). Preserves overlap/oldest-first
  ordering and the pre-LIMIT URL dedup from #271. The runtime duplicate-canonical
  hard stop remains an independent safeguard.
- listExcludedSharedSkuGroups() — read-only enumeration of deferred shared-SKU
  groups (sku, member canonical names, store_product_ids, reason) for the report.
  Touches no mappings/holds/observations.
- src/lib/tesco-campaign.ts (runTescoRecoveryCampaign): loops bounded runs (<=100)
  up to a request budget (<=1000), re-selecting fresh eligibility each iteration;
  CONTINUES only on result 'complete'; STOPS + reports on anything else
  (access_block/429/identity_validation_anomaly/parse/network/redirect/
  identity_hold_*/interrupted/unresolved_attempts/terminal_run/no_more_eligible/
  budget_exhausted). Never resumes terminal/interrupted runs or retries unknowns.
  Reconciles each completed run; the next claim re-checks lease/cooldown/ownership
  inside collectTescoSupervised (lost gate → non-complete → stop). Emits a single
  consolidated CampaignReport.
- scripts/tesco-recovery-campaign.ts — Work CLI (same JSONL SQL bridge, 90s
  deadline), `--mode --request-budget --max-per-run --dry-run|--confirm-run`.

Safety preserved (unchanged): exact identity, hold-and-continue for ordinary
mismatches, no-price rejection, pacing, circuit breakers (3 consecutive / >40%
after 10), Akamai/429 stops, leases/cooldowns, idempotent finalisation, durable
holds, URL uniqueness. Unexpected structural conflicts still hard-stop.

TESTS 671 pass (65 files; +7 campaign integration): shared-SKU excluded + never
requested + reported; selection before LIMIT; sequential bounded batches (>1 run,
no re-approval); budget respected; hold-and-continue across campaign; systemic/
terminal run stops the campaign (no continue); interruption stops + reports
unresolved (no retry); consolidated report has all sections. typecheck (incl.
campaign files added to tsconfig.tesco-supervised) / lint 0 err / behavioural /
build green. Focused PR; merge on green CI + no active Work session.

## FIX: batch selection enforces one request per URL/SKU — 26 October 2026

selectSupervisedCandidates is per-mapping, so two canonical mappings sharing one
Tesco SKU (hence one store_url), incl. equivalent synonyms, could BOTH be
selected. At runtime the second reservation raised attempt_already_recorded and
interrupted the batch (the avoidable interruption seen in the 5-request session).

FIX (defense-in-depth, independent of the shared-SKU pre-filter): the selector now
collapses to ONE row per requested URL BEFORE the limit — an added `url_unique`
CTE with row_number() over (partition by store_url order by id), take rn=1 — then
applies the existing batch ordering (expansion overlap desc / renewal observed_at
asc) + limit. So dedup happens pre-LIMIT and the batch is still filled with
distinct eligible URLs; overlap/oldest-first prioritisation preserved; peers still
carry the full same-SKU group for the runtime duplicate-canonical hard stop. A
belt-and-braces JS Set also guarantees URL uniqueness in the returned array.
No change to acceptance/identity/access rules, mappings, observations or holds.

TESTS (664 pass): new selectSupervisedCandidates URL-uniqueness suite — 3 mappings
on one SKU return exactly one candidate for that URL; dedup BEFORE limit fills the
batch with distinct URLs; renewal oldest-first ordering preserved through the
dedup CTE; a full live run over a shared-SKU group makes ONE request per URL with
NO attempt_already_recorded interruption. typecheck/lint(0 err)/behavioural/build
green. Focused PR; merge on green CI + no active Work session.

NOTE: this is the URL-uniqueness safeguard within the larger "large-tranche Tesco
recovery" objective (shared-SKU PRE-FILTER with consolidated exception reporting
and bulk consecutive runs). That broader campaign work is tracked separately; this
PR lands the per-URL uniqueness guarantee it depends on.

## FIX: duplicate-canonical masking in hold-and-continue — 25 October 2026

Narrow safety correction to the merged hold-and-continue (PR #269). BUG:
validateTescoCollectedIdentity returns an ordinary attribute conflict
(measure/variant/brand/pack) via classifyTescoReplacement BEFORE reaching its
duplicate-canonical (classifyTescoMapping) check, so a MATERIAL duplicate-SKU
conflict was masked and hold-and-continue proceeded when it should hard-stop.
Real examples: SKU 308828886 (Yogurt / Mixed Berry Yogurt / Sweet Chilli rice
cakes share one SKU) and SKU 306647106 (Lenor Spring Awakening / Summer Breeze
dryer sheets share one SKU) — verified in production (distinct canonical names,
non-equivalent term-sets).

FIX (narrow): new pure helper hasMaterialDuplicateCanonicalConflict() in
tesco-mapping-audit.ts independently inspects the product's SAME-SKU canonical
GROUP (mirrors the duplicate branch of classifyTescoMapping, isolated from the
attribute-conflict ordering). The collector computes it from target.peers and
passes it to classifyIdentityOutcome(reasons, productFound, materialDuplicate),
which now forces 'stop' when set — BEFORE accept/skip/hold — regardless of any
ordinary reason returned first. Genuine synonyms (equivalent canonical term-sets
across the whole group) are NOT flagged → preserved as hold-eligible. NO change
to acceptance rules, validator, mapping records, historical observations, or
existing holds.

TESTS: full suite 660 pass (64 files). New: tesco-material-duplicate.test.ts
(6 — both real SKU examples flagged, synonyms + unique not flagged, incomplete
group flagged); classifier tests for the materialDuplicate flag; PGlite
integration tests reproducing BOTH real SKUs end-to-end (stop, 0 observations);
strengthened breaker tests (interrupt after >=2 acknowledged holds → resume →
counters cumulative/consecutive NOT reset; lost hold-checkpoint ack → interrupted,
no further fetch, 0 observations). typecheck:tesco-supervised/discovery/branded
clean; lint 0 errors/22 warnings; behavioural 16; build OK. Delivered via a
focused follow-up PR; merge only on green CI + no active Work session.

## IMPLEMENTED: hold-and-continue on ordinary Tesco identity mismatch — 25 October 2026

Approved from PR #268 with refinements; implemented on branch
feat/tesco-batch-continuation (separate production-change PR; #268 kept as the
review record). NOT merged until verified + CI green + no active Work session.

COLLECTOR BEHAVIOUR CHANGE (exact): previously ANY identity rejection set
pageStop and `break` (ended the batch). Now, per product on a clean HTTP 200,
`classifyIdentityOutcome(reasons, productFound)` returns:
- accept (productFound && reasons.length===0) → finalise (unchanged).
- skip_no_price (only benign unavailable_or_no_regular_price) → non-accepting,
  non-terminal; move to next product.
- hold_continue (EVERY effective reason is an ordinary product-level mismatch:
  measure/pack/brand/variant/formulation/freshFrozen/productType/ownLabel
  conflicts + raw-vs-prepared) → the product is checkpointed+held (NO observation)
  and the batch CONTINUES to the next eligible product.
- stop (ambiguous-generic, different_sku/urlSku, missing_exact_product,
  duplicate-canonical, acquisition snapshot disagreement, OR any unknown reason —
  fail-closed) → end the batch (`identity_validation_anomaly`), unchanged.
All non-identity stops UNCHANGED: access_block(401/403)/429/http/network/
unsafe_redirect/parse, lease/ownership loss, lost-ack interrupted, pacing,
mapping/acquisition snapshot change.

CIRCUIT BREAKER (new): stop after 3 CONSECUTIVE holds
(identity_hold_consecutive_exceeded) OR when hold RATE >40% after ≥10 attempts
(identity_hold_rate_exceeded). Counters (consecutiveHolds/totalHolds/attempts)
persisted in scrape_runs.error_summary and re-seeded on resume → cannot be reset
or bypassed by interruption/resume. Continue only AFTER the rejection checkpoint
`execute()` resolves (acknowledgement confirmed); a lost ack → caught →
interrupted → stop (never continue on an unacknowledged checkpoint). NEVER-ACCEPT
invariant unchanged: a price is finalised only for accept.

SAFETY INVARIANTS VERIFIED: never accept failed identity; SKU/brand/variant/
quantity/mapping validation untouched; full rejected-product evidence + hold
preserved (page row outcome + identity_results, no price); restarts cannot
duplicate requests or bypass holds (held page row + `held` predicate +
completedUrls replay); pacing/lease/idempotent finalise preserved.

TEST RESULTS: full suite 646 pass (63 files; +53 vs prior 593) incl. 46 classifier
unit tests + 7 new PGlite integration tests (interspersed accept/hold, no-write
for held, 3-consecutive breaker, consecutive reset on accept, 40% rate breaker,
systemic missing_exact_product stop, breaker persistence across resume) + updated
pack-mismatch test (now hold-and-continue). typecheck:tesco-supervised/discovery/
branded clean; lint 0 errors/22 warnings (baseline); behavioural gate 16 pass;
Next build (CI=true) OK. No active supervised Tesco run (5 running rows are known
orphans, activeSupervisor null; gate no active lease; no recent pending) → safe to
merge. No Tesco request initiated; no AWS Tesco schedule enabled.

## PROPOSAL: hold-and-continue on ordinary identity mismatch (review only) — 25 October 2026

First supervised recovery batch succeeded: 2 trusted prices + 2 new 3-retailer
comparisons; the 3rd product was correctly HELD (stored canonical 1kg vs Tesco
700g = measure mismatch) and the batch stopped. Investigating a scalability
improvement so one ordinary, well-classified mismatch no longer terminates the
whole batch. PROPOSAL ONLY — production collector behaviour NOT changed.

Current behaviour: tesco-supervised-collection.ts sets identityStop on ANY reason
!= 'unavailable_or_no_regular_price' → pageStop → break (ends batch). Key fact:
the per-product rejection is ALREADY durably checkpointed (page row outcome +
identity_results + detail; no price finalised) BEFORE the break — so only the
break-vs-continue decision changes; the hold/evidence mechanism is untouched.

Proposed policy (docs/tesco-batch-continuation-proposal.md): after the durable
rejection checkpoint commits, CONTINUE (hold this product, skip to next) only when
EVERY effective reason is an ordinary product-level mismatch (measure/pack/brand/
variant/formulation/freshFrozen/productType/ownLabel conflicts, raw-vs-prepared,
ambiguous-generic). STOP (as today) on systemic/mapping-integrity signals
(different_sku/urlSku, missing_exact_product, duplicate-canonical, acquisition
snapshot disagreement) and ANY unknown reason (fail-closed). Hard stops unchanged
(access_block/429/http/network/redirect/parse, lease/owner loss, lost ack, pacing,
snapshot change). NEW circuit breaker: ≥5 consecutive holds → stop
(identity_hold_rate_exceeded); an accept resets the counter. NEVER-ACCEPT
invariant unchanged (accept iff reasons.length==0 && product found). Restarts can't
duplicate/bypass: the held page row + `held` predicate + completedUrls replay
already prevent re-request; continue only after a durably-acknowledged checkpoint
(lost ack → interrupted → stop).

Test evidence (DELIVERED, review-only, NOT wired in): pure classifier
src/lib/tesco-identity-disposition.ts + src/lib/__tests__/tesco-identity-
disposition.test.ts — 40 tests PASS (every CONTINUE/STOP reason token, mixed
reasons, product-not-found, fail-closed default, disjoint sets, never-accept).
Lint 0 / tsc clean. Full PGlite batch regression plan (interspersed holds+accepts,
durability ordering, systemic-stop, circuit breaker, transport-stop, lost-ack
interruption, restart-no-bypass, never-accept) specified in the doc, to be ADDED
with the implementation PR. No collector/matching/schedule change until reviewed +
approved.


## Tesco collection ROOT-CAUSE — CORRECTED with uncapped SQL — 25 October 2026

Supersedes the earlier same-day entry, which was WRONG because queries hit the
PostgREST 1000-row cap and I reasoned from truncated data. All figures below are
from UNCAPPED .range()-paginated read-only queries. No live Tesco request, no
schedule, no deploy, no matching change.

CORRECTIONS to the prior entry:
- Pages are 1,909 total with 1,861 `ok` (NOT 961). Only 1 access_block ever, 30
  unsafe_redirect, 6 http_error, 5 network_error, 6 pending.
- Renewals DID run 12–13 Oct. tesco price_observations per day:
  1 Oct=22, 8 Oct=285, 9 Oct=56, 12 Oct=234, 13 Oct=54 (all distinct products).
  So 234+54 = 288 products renewed on 12–13 Oct (your figure, confirmed). The
  288 refreshed to ~19–20 Oct expiry, NOT 15 Oct.
- Work's network classification is UNKNOWN — do NOT call it non-datacenter.
  Evidence only shows the `workspace-supervised` gate succeeded (0 blocks / 2
  successes) while the `vercel-dub1-canary` datacenter gate blocked (2 blocks / 0
  successes) and the 25 Oct AWS probe got 403. That shows datacenter egress is
  blocked and Work's egress worked; it does NOT establish WHY.

ACTUAL FAILURE SEQUENCE (uncapped evidence):
- 14 supervised Tesco runs 12–13 Oct (all run_scope=manual, renewal): 10
  success/complete (24–25 unchanged each), 3 degraded stop=http_error
  (0af44937, e1b55a0c, 7478987b), 1 degraded stop=interrupted (0d7fca1f). Bounded
  25-product batches; the http_error/interrupted ones stopped a batch early so
  the operator re-ran — explaining why 288 (not the full ~341) renewed.
- LAST Tesco observation = 2026-10-13T15:23:53Z. ZERO Tesco runs started after
  13 Oct. Collection simply CEASED after that session.
- The `workspace-supervised` gate went into a normal 15-min cooldown to
  13 Oct 15:39:25 (post-http_error pause), 0 blocks total — it was NOT an access
  block. The gate was healthy and was simply never operated again.
- Therefore the 288 (and the un-renewed remainder) expired ~19–20 Oct because NO
  renewal session was run in the 16–19 Oct window. This is an OPERATIONAL-
  CONTINUITY failure of a HUMAN-OPERATED process (no durable schedule/alert to
  prompt the next session), NOT a new block and NOT a code fault.

RECONCILE (read-only; do NOT re-request unknowns):
- 6 pending (unknown-outcome) pages, never resolved:
  285859740 (29 Sep), 308853589 (30 Sep), 314109029 (8 Oct), 317854748 (9 Oct),
  Glenisk listing (10 Oct), 311944507 (12 Oct). Preserve as evidence; reconcile
  via `--reconcile RUN_UUID`, never mark success or retry.
- 1 stalled supervised run: tesco_supervised_expansion_a502af52 RUNNING since
  9 Oct with activeSupervisor=null (orphaned; its pending page is 317854748).
  Plus 4 ancient pepesto_tesco_eval runs stuck 'running' since 20–21 Aug
  (unrelated legacy evals). These need reconcile-only closure.

IDENTITY vs RETRIEVAL (uncapped, still the yield cap for EXPANSION growth):
retrieval overwhelmingly succeeds (1,861 ok); identity rejection is the main
reason a fetched product is not accepted — on ok pages: 853 "no full exact
canonical identity", 237 measureExactnessFailed, 236 measureConflict, 203
brandConflict, etc. Accepted trusted observations are the per-day counts above.
These are the safeguards working as designed; do NOT weaken them.

RECOVERY eligibility (CORRECTED — exact selectSupervisedCandidates held
predicate, uncapped; user-verified): 2,461 tesco mappings → 2,380
resolved+canonical → 1,510 proven → 745 HELD → **765 EXPANSION-ELIGIBLE**.
My earlier 1,506 was WRONG: it applied only the pending/24h part of `held` and
OMITTED clause 3 (historical failure / identity holds — any post-observation
page with outcome<>'ok' OR non-empty identity_results reasons for that product).
With observed_at NULL (all expired), coalesce(observed_at,'-infinity') makes
clause 3 evaluate every historical failed/identity-flagged page as a hold → 745.
Within the ORIGINAL 341 cohort: 325 eligible, 16 held (user-verified). DO NOT
remove or bypass holds. NOTE: `--reconcile RUN_UUID` only REPORTS run state; it
does NOT close/resolve pending requests — the 6 pending + orphaned run stay
preserved until an independently reviewed reconciliation procedure. Recovery is
supervised EXPANSION on the permitted (Work) egress, ordered by OVERLAP (fresh
Dunnes + SuperValu peers first) — commercial priority is three-retailer
comparisons, then broader Tesco coverage. The selector orders by overlap, NOT the
341 cohort (verified: first 25 eligible all have both peers; only 13 are
original-cohort). The 325 original-cohort-eligible are a tracked subset recovered
as they surface in overlap order, not special-cased. Full Work-session runbook
(command, eligibility, reconciliation, safety, stop conditions, verification) in
docs/tesco-recovery-plan.md.

FEASIBILITY: AWS-native autonomous collection remains NOT viable on current
datacenter egress (403). But the PRIMARY lesson is that the proven supervised
path STOPPED because the manual renewal cadence was not sustained — fixable with
DURABLE EXECUTION TRACKING + TIMELY EXPIRY ALERTS, independent of the egress
question. Tesco schedule stays DISABLED. Policy: no IP rotation/proxy/cooldown
weakening.

## AWS-native Tesco collection — FEASIBILITY ASSESSMENT (no build) — 25 October 2026

Assessment only; nothing built; Tesco schedule left DISABLED and
TESCO_VERCEL_WORKER_ENABLED=false (verified unchanged).

Runner (reviewed): entry scripts/tesco-supervised-collect.ts; core
src/lib/tesco-supervised-collection.ts; fetch/parse/identity/stop in
src/lib/tesco-direct-collection-core.ts. "Supervised" = human-in-the-loop at the
DATABASE TRANSPORT layer: the Node process holds NO DB credential and emits each
SQL query as JSONL on stdout; a human runs it via the authenticated Supabase SQL
connector and returns rows on stdin ("SQL bridge"). Transport to Tesco is a
single plain fetch (honest UA, manual redirects, 20s timeout) — NO ScrapingBee,
NO proxy, NO retries. Safeguards intact: exact SKU + title/brand/pack identity
(validateTescoCollectedIdentity + classifyTescoReplacement/Mapping), mapping-
snapshot re-assert under lock, egress lease on gate `workspace-supervised-
20260929` (must be enabled=false), 10s pacing, idempotent finalise via
finalize_store_scrape_product + scrape_product_receipts, checkpoint rows in
tesco_direct_collection_pages. Stop conditions: 401/403/Akamai challenge →
access_block (48h cooldown); 429 → rate_limited (15m/Retry-After); unsafe_redirect
/network_error stop the whole batch; one attempt only.

KEY NETWORK FINDING (access risk): ECS tasks run in PUBLIC subnets with
assignPublicIp=ENABLED and there is NO NAT gateway, so task egress uses a RANDOM
ephemeral AWS eu-west-1 public IP that changes every launch. The 2 Elastic IPs
(52.212.195.119 / 54.155.23.179) are bound to the ALB, NOT task egress. Random
AWS datacenter IPs are the exact profile Akamai (Tesco's protection) tends to
block — so Tesco access from AWS is UNLIKELY by default and must NOT be assumed
from the ChatGPT-Work success (different network identity). Private subnets have
no egress at all (no NAT).

SQL-BRIDGE replacement: autonomy needs a real ExecuteSql adapter. The Supabase
SERVICE key is an HTTP/PostgREST key, NOT a Postgres password — but the runner's
DO-blocks are raw PL/pgSQL, so they need a direct least-privileged Postgres
connection (TLS) to the pooler, scoped to the specific tables/RPCs. This can
preserve collection/finalisation semantics byte-for-byte (same SQL), only
swapping the transport from stdin/stdout to a pg client.

ELIGIBILITY (read-only, no mutation): current trusted Tesco prices in
latest_prices = 0 (the 341 fully expired). RENEWAL mode selects nothing (needs a
latest_prices row). EXPANSION mode (observed_at IS NULL + proven + resolved +
canonical URL + not held) is the ONLY path to the expired cohort. Sampled reads
(capped by PostgREST 1000-row limit) confirmed the direction: proven+canonical
tesco mappings with no fresh price are expansion-eligible; exact count pending an
uncapped query. `held` (failed attempt/identity flag in last 24h) may trim a few.

SMALLEST AWS FOOTPRINT (if later approved): one manually-triggered ECS run-task
on the EXISTING cluster (reuse the `scheduled` task def pattern, command =
node --conditions=react-server --import tsx scripts/…), bounded --limit, no new
service, no scheduler — plus the ExecuteSql pg-adapter and a fixed-egress
decision. Cost ≈ a few cents per bounded run (Fargate 0.5vCPU/1GB for minutes);
the real cost driver is the egress arrangement, not compute.

CONNECTIVITY TEST RESULT (25 Oct, user-authorised, ONE request): Tesco BLOCKED
the AWS egress. Single GET via the existing fetchTescoCollectedPage transport to
https://www.tesco.ie/shop/en-IE/products/306943101 (a previously-'ok' product)
from a bounded one-off ECS task in a public subnet → **HTTP 403, outcome
access_block**, 311 ms, body 411 bytes (challenge page, not product JSON),
expected product NOT accessible, same-origin (no redirect). Egress was a random
AWS eu-west-1 public IP (observed 18.201.73.122 on an earlier aborted attempt;
the model is confirmed). The transport's stop rule fired correctly: one attempt,
no retry/route-switch. NO Supabase writes (probe never touches the DB; task had
no DB secrets). The probe lives at src/workers/tesco-connectivity-probe.ts;
throwaway probe task defs deregistered. (Two earlier task attempts failed to
start / ERR_MODULE_NOT_FOUND and made ZERO Tesco requests — the 403 was the first
and only request.)

CONCLUSION: the existing supervised collector CANNOT run from the current AWS
egress — Akamai blocks AWS datacenter IPs (the risk we flagged, now evidenced).
Per policy: do NOT rotate IPs/proxies/shorten cooldowns. Realistic authorised
options to report (NOT implemented): (a) a fixed-egress NAT+EIP — but a single
AWS EIP is still an AWS datacenter IP and likely still blocked, so low-confidence;
(b) a licensed/approved product-data source or an explicitly sanctioned
fixed-egress arrangement with a non-datacenter reputation. The supervised runner
itself remains viable wherever egress is permitted; the blocker is purely
network identity. Tesco schedule stays DISABLED.

## Retailer canaries — SuperValu LIVE, Dunnes blocked on matching — 25 October 2026

Added per-retailer control: new `enabled_retailers` var gates the per-store
*_WORKER_ENABLED flags (ecs.tf + workers.tf), so retailers activate one at a time.
Set enable_retailer_workers_on_aws=true (DISABLE_RETAILER_COLLECTION=false) and
enabled_retailers=["dunnes","supervalu"] (Tesco stays OFF).

Canary results (manual limit=3 triggers via the website route + CRON_SECRET; SQS
→ consumer rev 3 pipeline):
- **SuperValu: PASS** — run vercel_supervalu_20261025084738: 3 fetched, 3
  extracted, 0 failed, 100% coverage, inserted 0 / unchanged 3 (prices current;
  correctly no redundant writes). direct_product_page transport, no Akamai block.
  → supervalu-scrape-trigger schedule ENABLED.
- **Dunnes: pipeline OK, collection FAILS** — run vercel_dunnes_20261025083752: 3
  attempted, 8 fetched, 0 extracted, 3 failed (no_confident_match at the matching
  stage, is_retryable=false), 0 inserted. The AWS pipeline works end-to-end and
  reached Dunnes (real candidates+prices returned), but exact-identity matching
  rejected all 3 — e.g. Carrots: stored SKU 100807381 present in candidates yet
  rejected. This is a PRE-EXISTING matching-strictness issue (same code ran on
  Vercel), NOT an AWS/access/migration regression, and crucially 0 bad writes —
  trusted-price protection held. → dunnes-scrape-trigger schedule stays DISABLED
  pending a matching-confidence fix (separate work).

Schedules now: 7 low-risk + supervalu-scrape-trigger ENABLED; dunnes-scrape-
trigger + pepesto-tesco-retrieve DISABLED. Consumer 1/1 on rev 3 (collection
env). No duplicate execution (Vercel crons off; Vercel queue triggers removed in
merged vercel.json).

NEXT: (a) investigate/fix Dunnes matching confidence, then canary + enable its
schedule; (b) Tesco recovery (pepesto-tesco-retrieve) handled separately with
egress lease/cooldown/Akamai stop conditions. Work continues on branch
ops/post-merge-retailers (PR to follow; infra changes already applied to prod).

## PR #265 MERGED to main — single source of truth — 25 October 2026

PR #265 (AWS migration) merged to `main` via SQUASH (merge commits disallowed on
the repo) as commit `0cce714`. `main` is now the single source of truth.

- Conflict resolved: `.github/workflows/aws-ecr-deploy-image.yml` (add/add vs
  #266) — kept the branch's SEO build args (BUILD_APP_ENV / BUILD_SUPABASE_READ_
  ONLY); resolution is a strict superset of main's version.
- CI on the PR and on main post-merge: PASS (lint 0 errors, 593 tests,
  typechecks, behavioural gate, Next build, Docker validation, Terraform
  validate). Local build reproduced CI with CI=true (the earlier local build
  "failure" was only the missing CI=true escape hatch hitting the placeholder
  Supabase URL — not a regression).
- Vercel production deploy for the merge commit: SUCCESS. Merged vercel.json has
  NO crons and NO queue triggers (verified), so the Vercel redeploy introduces no
  background execution; queue routes kept as plain functions for rollback.
- AWS post-merge: website 2/2 healthy (rollout complete), SQS consumer 1/1, live
  www 200 / apex 301. `tofu plan` = No changes (zero drift; deployed infra matches
  merged Terraform).

NEXT: retailer canaries — Dunnes + SuperValu first, then Tesco recovery.

## Vercel Cron/Queue migration — crons + queues on AWS; retailers next — 24 October 2026

SCHEDULED JOBS: Vercel crons disabled (dashboard). 7 low-risk AWS schedules
ENABLED (weekly-digest, check-alerts, agent-tasks, price-watchdog +thursday,
product-embeddings, scrape-watchdog) via new `enabled_schedules` allowlist; the 3
retailer-scrape triggers (dunnes/supervalu/pepesto-tesco-retrieve) stay DISABLED.
Canary: ran scrape-watchdog via the scheduled task → exit 0, route HTTP 200
against prod Supabase (reported real coverage; emailSent:false). Single execution
path confirmed.

QUEUES: SQS consumer running (worker_desired_count=1), long-polling all 6 topics;
website flipped to QUEUE_BACKEND=sqs (web 2/2 healthy, rollout complete). Safe
because the only live queue producer (agent-events → agent-product-changes) fires
during scrapes, which are paused; retailer scrape-trigger producers are disabled.
No in-flight messages (reconciliation). vercel.json queue triggers + crons REMOVED
on the branch (commit ccf0aef) so a Vercel redeploy can't resume duplicates —
NEEDS the user to deploy to main (queue routes kept as plain functions for
rollback).

tfvars now: enable_workers=true, worker_desired_count=1,
website_queue_backend=sqs, worker_schedule_state=DISABLED,
enabled_schedules=[7 low-risk], enable_retailer_workers_on_aws=false,
image_tag(+worker)=df9f0c1-prod.

NEXT — RETAILERS (staged canary): enable_retailer_workers_on_aws=true flips
DISABLE_RETAILER_COLLECTION→false and the per-store *_WORKER_ENABLED flags.
Then enable the retailer schedules one retailer at a time via enabled_schedules
(dunnes + supervalu first via canary, Tesco separately), preserving exact-identity
validation, trusted-price protection, request limits, egress lease/cooldown,
Akamai stop conditions. Watch ScrapingBee cost + coverage. Vercel retained for
rollback; project NOT paused.

WORKER FIX HISTORY (this session): (1) entrypoint execs worker command; (2)
website_queue_backend decouples producer routing from provisioning (+ website
task-role SQS SendMessage, AWS_REGION env); (3) workers run with
--conditions=react-server to neutralise server-only. Prod image df9f0c1-prod.
Full details in the prior dated entry below.

## Vercel Cron/Queue migration — PREPARATION done, worker bugs fixed — 24 October 2026

Two activation blockers (user-identified) FIXED + proven:
1. Worker startup: docker-entrypoint.sh ignored the ECS `command` override (always
   ran web+Eve). Now execs the command when given; web task (no command) still
   runs web+Eve. Required a prod image rebuild → `df9f0c1-prod`.
2. Queue routing coupling: website QUEUE_BACKEND was tied to enable_workers. New
   `website_queue_backend` var (default "vercel") decouples producer routing from
   provisioning. Added website task-role SQS SendMessage policy (gated on worker
   stack) + AWS_REGION env.
3. (Found during canary) workers import route modules pulling in `server-only`,
   which throws outside Next. Fixed by running worker tasks with
   `--conditions=react-server` (resolves server-only to its no-op). CANARY PROVED
   the consumer starts and long-polls all 6 topics (region eu-west-1), healthy.

PREPARATION STAGE APPLIED (inert): 6 SQS topic queues + 6 DLQs, SQS consumer
service (desired=0), 10 EventBridge schedules (ALL DISABLED), worker/scheduler
IAM. Website on `df9f0c1-prod`, 2/2 healthy, STILL routing QUEUE_BACKEND=vercel,
DISABLE_RETAILER_COLLECTION=true. Vercel continues ALL processing. Nothing runs
twice.

Reconciliation (read-only SELECT on prod Supabase): NO in-flight work to drain —
`recent_runs_24h` empty; the 6 `scrape_runs` stuck 'running' are stale (newest
Oct 9, rest August = orphaned). Tesco egress pool: no lease held (leased_until
null on both keys); canary key in expired cooldown, other disabled. Safe window.

tfvars now: enable_workers=true, worker_desired_count=0,
worker_schedule_state=DISABLED, website_queue_backend=vercel,
enable_retailer_workers_on_aws=false, image_tag(+worker)=df9f0c1-prod.

NEXT (scheduled-jobs stage): user disables Vercel crons (Project Settings → Cron
Jobs); then enable low-risk AWS schedules (weekly-digest, check-alerts,
agent-tasks, price-watchdog(+thursday), product-embeddings, scrape-watchdog),
keeping the 3 retailer-scrape triggers DISABLED until per-retailer canary. Then
queue stage (consumer up + website_queue_backend=sqs + remove 6 Vercel queue
triggers), then retailers (Dunnes/SuperValu canary, Tesco separate).
Vercel retained for rollback; project NOT paused/deleted.

---

## MIGRATION COMPLETE: www + apex serving from AWS — 24 October 2026

Both production domains now serve from AWS ECS Fargate (via ALB; apex via Global
Accelerator). Customer-facing migration DONE.

- apex `supermarket.ie` A → GA IPs 166.117.14.195 + 166.117.236.132 (propagated
  to all tested resolvers incl. Google). Over real DNS: apex → 301 →
  https://www.supermarket.ie (full chain → 200), apex cert = Amazon ACM
  `supermarket.ie` (verify=0). GA endpoint HEALTHY.
- www `www.supermarket.ie` → ALB, 200, Let's Encrypt cert (verify=0),
  indexable, canonical=www.
- ECS 2/2 healthy; CloudWatch clean (no errors, no read-only write-blocks).

apex CAA: NONE present (user added the two A records; CAA records not added).
NOT a blocker — CAA governs issuance, not serving; both certs already issued; apex
was always unrestricted (no regression). The recommended CAA (`amazonaws.com` +
`letsencrypt.org`) is OPTIONAL hardening for future renewals; add when convenient.

Vercel remains live during residual propagation (apex/www caches expiring on the
old long TTLs) and as rollback. Rollback: www CNAME →
e2ae0df6f59fc39f.vercel-dns-017.com; apex A → 216.198.79.1.

REMAINING FOR FULL VERCEL INDEPENDENCE (next priorities, NOT done):
1. Vercel Cron — scheduled jobs (retailer collection triggers, price
   finalisation, scheduled notifications). AWS replacement in-branch (EventBridge
   Scheduler → ECS tasks) provisioned DISABLED. Enable AWS + disable Vercel in ONE
   controlled change to avoid duplicate execution.
2. Vercel Queues — background job delivery. AWS replacement (SQS + consumer
   service) provisioned with desired_count=0, enable_workers=false,
   QUEUE_BACKEND=vercel. Flip to SQS consumer + QUEUE_BACKEND=sqs in the same
   controlled change.
3. Replace imported Let's Encrypt www cert with ACM-managed (DNS-validated now
   that www is on the ALB) for auto-renew; LE expires 2027-01-20.
Until (1)+(2) are done, Vercel still runs the background/scheduled workload, so
the platform is NOT yet fully independent. PR #265 still DRAFT (do not merge as
part of this).

---

## www CUT OVER to AWS (apex pending) — 24 October 2026

The user updated the `www.supermarket.ie` CNAME at Register365 →
`smie-prod-alb-48303444.eu-west-1.elb.amazonaws.com`. Propagating on existing TTL
(~9.4h): authoritative Register365 NS + Cloudflare + Quad9 already return the
ALB; Google still cached on Vercel (coexistence window, expected + safe). VERIFIED
on AWS via a switched resolver: TLS = Let's Encrypt www cert (valid); /,/shop,
/terms,/api/products,/eve/v1/info = 200; NO x-robots-tag (indexable); canonical=
www; revalidate 401 / subscribe(no-email) 400 (write path live, no data created);
Eve /v1/info full payload; products API real data. ECS 2/2 healthy, rollout
COMPLETED, both targets healthy, ALB receiving real requests, CloudWatch clean
(no errors, no PreviewReadOnly write-blocks). Vercel still live for the resolvers
that haven't switched + as rollback.

NEXT: once www has largely propagated + stayed healthy, user adds apex records
(CAA amazonaws.com + letsencrypt.org; A → 166.117.14.195 + 166.117.236.132). Then
post-cutover: swap LE www cert for ACM-managed (auto-renew; LE expires
2027-01-20), migrate Vercel Cron + Queues.

Rollback (still available): www CNAME → e2ae0df6f59fc39f.vercel-dns-017.com.

---

## Cutover READY: GA live, production posture live, SEO blocker fixed — 24 October 2026

All pre-DNS readiness checks PASS. (www now cut over — see entry above.)

Global Accelerator (PROVISIONED, DEPLOYED, approved ~$25/mo): accelerator
`d829ace4...`, status DEPLOYED, ALB endpoint HEALTHY. **Two static anycast IPs
for the apex A records: 166.117.14.195 and 166.117.236.132.** DNS name
`ac36b1ed45ae4a060.awsglobalaccelerator.com`. 443 + 80 listeners; endpoint
groups in eu-west-1 fronting the ALB with client-IP preservation. Fix applied:
endpoint groups needed explicit `endpoint_group_region=eu-west-1` (they first
failed because the us-west-2 control-plane provider alias made them default to
us-west-2). Verified via BOTH GA IPs: apex 301→https://www.supermarket.ie (TLS
ok), www 200 (TLS ok), http:80→301.

Production posture (LIVE on task def rev 9, image dcacbae-prod, 2/2 healthy):
APP_ENV=production, SUPABASE_READ_ONLY=false (writes on), DISABLE_OUTBOUND_EMAIL
=false (transactional email on), NEXT_PUBLIC_SITE_URL=https://www.supermarket.ie.
Secrets wired: MAGIC_LINK_SECRET (cross-validates Vercel sessions),
RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY. Retailer collection + workers + queue
consumers stay DISABLED (DISABLE_RETAILER_COLLECTION=true, enable_workers=false,
QUEUE_BACKEND=vercel) — Vercel keeps them.

CRITICAL SEO BLOCKER FOUND + FIXED (caught during step-3 verification): next.
config.ts computes the X-Robots-Tag `noindex` header from isNoIndexEnv() at BUILD
time, not runtime. Image 14d960e-prod was built with APP_ENV=preview, so it baked
`noindex,nofollow` permanently on all responses — would have deindexed the site
at launch. Fix: Dockerfile + aws-ecr-deploy-image.yml now build the prod image
with BUILD_APP_ENV=production (and BUILD_SUPABASE_READ_ONLY=true so the prerender
stays SELECT-only). Rebuilt as dcacbae-prod and deployed. VERIFIED: no
x-robots-tag header, robots.txt now `Allow: /` with sitemap. Commit dcacbae.

Verification summary (via GA IP, no DNS change): routes /,/shop,/terms,
/api/products,/eve/v1/info = 200; /api/agent/briefing + /api/revalidate(no
secret) = 401; /api/subscribe (no email) = 400 "Email is required" (write path
live, no row written); canonical=www; HTTPS valid on www + apex; CloudWatch clean
(no errors in last 15m). HA: 2 tasks across 2 AZs, autoscaling 2–6.

NEXT = user performs the DNS cutover at Register365 (exact records below /in
docs/aws-cutover-runbook.md), www first then apex. TTLs NOT lowered (account
can't) → coexistence window on existing TTLs, safe via shared Supabase + magic-
link secret. Vercel retained for rollback. Post-cutover: replace imported LE www
cert with ACM-managed (auto-renew; LE expires 2027-01-20); then migrate Vercel
Cron + Queues.

FINAL CUTOVER DNS (Register365; TTLs unchanged):
  1. www.supermarket.ie  CNAME -> smie-prod-alb-48303444.eu-west-1.elb.amazonaws.com
     (replaces e2ae0df6f59fc39f.vercel-dns-017.com)
  2. after www healthy — apex:
     supermarket.ie  CAA  0 issue "amazonaws.com"
     supermarket.ie  CAA  0 issue "letsencrypt.org"
     supermarket.ie  A    166.117.14.195    (replaces 216.198.79.1)
     supermarket.ie  A    166.117.236.132
Rollback: www CNAME -> vercel-dns target; apex A -> 216.198.79.1.

## TTL-lowering dropped; www-first coexistence cutover — 22 October 2026

Register365 account cannot change DNS TTLs, so TTL lowering is REMOVED as a
prerequisite. Cutover proceeds on EXISTING TTLs (apex A 86400 / www CNAME
~34000). This creates a COEXISTENCE WINDOW during propagation (up to ~24h apex /
~9.4h www) where some visitors hit Vercel and others hit AWS — SAFE because both
share one backend + compatible auth:
  - Same production Supabase (identical NEXT_PUBLIC_SUPABASE_URL +
    SUPABASE_SERVICE_ROLE_KEY) → same data for reads/writes.
  - Same MAGIC_LINK_SECRET + VENDOR_MAGIC_LINK_SECRET (byte-exact Vercel→AWS) →
    sessions/magic links issued by either environment validate on the other.
  (Re-confirmed the AWS secrets exist/match; values not echoed.)
A single user action is served by a single host, so no double-send of
transactional email in the window. Scheduled email stays Vercel-only (AWS has no
cron/queue trigger).

Plan now: www FIRST (CNAME → ALB), verify + monitor AWS through propagation, then
apex (A → Global Accelerator static IPs) once www is confirmed healthy. Vercel
stays fully live throughout as rollback. Rollback is bounded by the existing TTLs
(up to ~9.4h/~24h to fully drain) — accepted, since Vercel is never taken down.
Runbook (docs/aws-cutover-runbook.md) sections 5–6 rewritten accordingly; the
pre-cutover production-posture config + GA provisioning/verification still happen
BEFORE any DNS change. GA still gated on explicit cost approval; no production DNS
until the user approves the final records.

## Cutover sequence corrected + Global Accelerator prepared — 22 October 2026

Two correctness bugs in the cutover plan were found (by the user) and fixed:

1. **Sequence bug** — the earlier runbook moved `www` DNS to AWS BEFORE setting
   `test_mode=false`, which would have sent live customers to a READ-ONLY app
   (failed sign-ins/registrations). Corrected order: configure full production
   posture on AWS and verify via `--resolve` FIRST, then provision/verify Global
   Accelerator, lower TTLs, and only then flip DNS.
2. **Email-disabled-in-production bug** — `DISABLE_OUTBOUND_EMAIL` is a GLOBAL
   switch in `src/lib/resend.ts`: when true it short-circuits ALL Resend sends,
   including TRANSACTIONAL magic-link + registration-verification email, not just
   scheduled notifications. The Terraform set `email_blocked = test_mode ||
   !enable_outbound_email_on_aws`, so launching with
   `enable_outbound_email_on_aws=false` would silently suppress all auth email.
   Fix: at cutover set `enable_outbound_email_on_aws=true`. No duplicate-email
   risk — transactional mail is triggered by whichever host serves the user (and
   Vercel stops serving www post-cutover); scheduled mail is never *triggered* on
   AWS (no cron runner, consumers off), independent of this flag. Tightened the
   variable's doc comment in variables.tf to state this.

Apex mechanism chosen: **Option A — AWS Global Accelerator** (keeps Register365
as DNS host; no nameserver migration). Terraform prepared in
`infra/terraform/global-accelerator.tf`: accelerator + 443/80 listeners + two
endpoint groups forwarding to the existing ALB, with client-IP preservation.
Gated behind `enable_global_accelerator` (DEFAULT FALSE). Uses an aliased
us-west-2 provider (GA control-plane region). `tofu validate` passes; a plan with
the toggle on shows **5 to add, 0 change, 0 destroy**. NOT APPLIED — awaiting the
user's explicit cost approval (BILLABLE).

Global Accelerator cost (billable while provisioned): fixed $0.025/hr (~$18/mo) +
2 static IPv4 at $0.005/IP/hr (~$7.30/mo) + small DT-Premium per-GB ≈ **~$25/mo
fixed** + a few $ data. Outputs `global_accelerator_static_ips` (the two apex A
targets) and `global_accelerator_dns_name`.

Production-posture plan verified as a diff (not applied): `test_mode=false` →
`APP_ENV=production` + `SUPABASE_READ_ONLY=false`; `enable_outbound_email_on_aws
=true` → `DISABLE_OUTBOUND_EMAIL=false`; `public_base_url` → www. Workers /
retailer collection / scheduled jobs stay disabled (`enable_workers=false`,
`enable_retailer_workers_on_aws=false`, consumer desired_count 0, QUEUE_BACKEND=
vercel) so Vercel keeps handling them with no duplicate execution.

Post-cutover follow-ups (documented in docs/aws-cutover-runbook.md): (a) replace
the imported Let's Encrypt www cert with an ACM-managed cert (DNS-validated once
www is on the ALB) so renewal is automatic — LE cert expires 2027-01-20; (b)
migrate Vercel Cron + Queues to the in-branch EventBridge/SQS stack (enable AWS
workers AND disable Vercel workers in one controlled change) — platform is NOT
fully independent until these are removed.

## www TLS solved via Let's Encrypt DNS-01 + apex→www edge redirect — 22 October 2026

The `www` TLS blocker is SOLVED without any broken-HTTPS window. ACM could not
issue for `www` (the Vercel CNAME's CAA excludes Amazon), but that same CAA
authorises `letsencrypt.org`, so a Let's Encrypt cert was obtained via DNS-01 and
imported into ACM — all before touching `www` DNS.

What was done (no production DNS changed; Vercel still authoritative/live):
- **Let's Encrypt cert for `www.supermarket.ie`** via certbot manual DNS-01.
  Validation record `_acme-challenge.www.supermarket.ie TXT =
  2R2IJHP7P3mGmOR3qghHii29b96J6XvwXwyZZMbr68o` was added by the user at
  Register365; confirmed on Google/Cloudflare/Quad9/authoritative NS; cert
  ISSUED (ECDSA P-256, expires 2027-01-20). Finding: `_acme-challenge.www` is NOT
  shadowed by the `www` CNAME (it resolves in the Register365 zone), so DNS-01
  works directly with no alias/delegation.
- **Imported into ACM eu-west-1** as `a6079f96-c4a9-4a2c-aaf3-3fa602003258`
  (type IMPORTED, Let's Encrypt, ISSUED). Key material kept in a chmod-700 temp
  dir OUTSIDE Dropbox/Git/logs; never committed.
- **Attached to the ALB HTTPS listener via SNI** (added to
  `additional_certificate_arns`). Listener now serves THREE certs: `cca36c0b`
  aws-preview (default), `a2cf0cf8` apex (ACM), `a6079f96` www (Let's Encrypt).
  VERIFIED against both ALB nodes via `curl --resolve` (no prod DNS change):
  `www.supermarket.ie` HTTP/2 200, `ssl_verify_result=0`, canonical=www. The
  ECDSA cert took ~45s to propagate across ALB nodes after attach, then solid on
  TLS 1.2 + 1.3.
- **apex→www 301 at the ALB edge** (replaces Vercel's apex redirect, removing
  that dependency): new `aws_lb_listener_rule.apex_redirect` (vars
  `apex_redirect_host="supermarket.ie"`, `canonical_www_host="www.supermarket.ie"`),
  priority 10, matches Host `supermarket.ie` only (inert until apex DNS points at
  the ALB). VERIFIED: `supermarket.ie/shop?x=1` → 301
  `https://www.supermarket.ie/shop?x=1` (path+query preserved); www + aws-preview
  unaffected. (ALB echoes a cosmetic `:443` in Location — standards-compliant,
  browsers normalise it.)

App readiness (image `14d960e-prod`, 2/2 tasks healthy, read-only posture):
`/`, `/terms`, `/shop`, `/api/products`, `/eve/v1/info` all 200;
`/api/agent/briefing` + `/api/revalidate` (no secret) 401. Write-capable features
(auth, registration, transactional email, Eve writes) were proven in the 21 Oct
controlled read-write test; secrets (Resend/Anthropic/Supabase service-role/
magic-link) are loaded. At cutover, `test_mode=false` enables writes + email while
retailer collection + workers + scheduled jobs stay disabled (no duplicate
execution with Vercel).

APEX CUTOVER CONSTRAINT (must choose a mechanism): Register365 uses plain DNS and
the apex is currently a plain **A record** to Vercel's stable IP `216.198.79.1`.
An AWS ALB has **no static IP** (its IPs rotate), so the apex A record must NOT
point at raw ALB IPs. No Route 53 zone and no Global Accelerator exist yet.
Supported options (pick one before apex cutover):
  (A) **AWS Global Accelerator** in front of the ALB → 2 static anycast IPs →
      apex A → those IPs. ~\$18/mo + data. Keeps Register365 as DNS host.
  (B) **Migrate the zone to Route 53** → apex ALIAS → ALB (free, auto-tracks ALB
      IPs). Changes authoritative nameservers (larger change, slower rollback).
  (C) **Leave apex on Vercel** (apex→www 301 continues there) and move only `www`
      to AWS now; handle apex later. Smallest blast radius.
The `www` cutover does NOT depend on this — `www` is a CNAME and can move to the
ALB immediately with valid TLS already staged.

CURRENT PRODUCTION DNS (rollback baseline, captured 22 Oct):
  apex `supermarket.ie`  A      216.198.79.1            TTL 86400 (24h — LOWER FIRST)
  `www.supermarket.ie`   CNAME  e2ae0df6f59fc39f.vercel-dns-017.com  TTL ~34000
  apex CAA: none (unrestricted). ALB: smie-prod-alb-48303444.eu-west-1.elb.amazonaws.com
See docs/aws-cutover-runbook.md for the exact cutover + rollback steps.

## AWS production image + apex cert staged; cutover-ready — 21 October 2026

Status: the AWS ECS Fargate environment is cutover-ready for the **apex**
(`supermarket.ie`) with zero TLS gap; `www.supermarket.ie` must wait for a
Vercel-exit window (CAA, below). Service is back to READ-ONLY posture. Vercel
remains live and authoritative for `www`/apex until the user flips DNS.

Production hostname image: `14d960e-prod` — built via GitHub Actions
(`image_mode=prod`, `NEXT_PUBLIC_*`/base URL baked to `https://www.supermarket.ie`),
pushed to ECR `smie-prod`, and deployed to the HA service (2 tasks). Verified on
the ALB: `/` 200, canonical = `https://www.supermarket.ie`, and `X-Robots-Tag:
noindex` on non-canonical hosts (aws-preview / raw ALB) per the SEO guard — only
www/apex will be indexable once they serve from AWS.

Apex TLS staged ahead of cutover (zero-gap): apex-only cert
`a2cf0cf8-54f4-42ec-9d3c-bdb8c898a5fa` (`supermarket.ie`) is ISSUED and attached
to the HTTPS listener via **SNI** (new `additional_certificate_arns` var +
`aws_lb_listener_certificate.extra`). The listener now serves valid TLS for BOTH
`aws-preview.supermarket.ie` (default, `cca36c0b`) and `supermarket.ie` (SNI).
Verified via the ALB: apex `https` 200, `ssl_verify_result=0`; aws-preview still
200. So the instant the apex A/ALIAS resolves to the ALB, valid TLS serves — no
certificate gap. (The earlier www+apex cert `cebaa35e` FAILED again on the `www`
CAA; apex-only is the cutover vehicle.)

READ-ONLY revert (done): after the controlled read-write test the service was
returned to `test_mode=true`. Task definition **revision 7** now has
`APP_ENV=preview` and `SUPABASE_READ_ONLY=true`; rolling deploy COMPLETED, 2/2
tasks HEALTHY, single deployment. The environment is read-only against the
production Supabase again. (`test_mode` is runtime-only — it sets APP_ENV +
SUPABASE_READ_ONLY env, not baked into the image.) Workers, retailer collection,
and outbound email remain DISABLED.

Cutover plan (apex-first; user drives DNS, agent drives AWS cert/listener):
1. User lowers www/apex DNS TTL (~60s) ~24h ahead; confirms the apex rollback
   target (current apex record at Register365) before the window.
2. At the window: add apex CAA `supermarket.ie. CAA 0 issue "amazonaws.com"` and
   `0 issue "letsencrypt.org"`; repoint apex `supermarket.ie` → ALB (zero TLS gap
   via the staged `a2cf0cf8` SNI cert).
3. Repoint `www.supermarket.ie` → ALB (leaves Vercel). Now re-request the `www`
   ACM cert (it will validate — `www` no longer governed by Vercel's CAA), poll
   ISSUED, add it to the listener via `additional_certificate_arns`, apply.
4. Verify www/apex TLS + real journeys; watch ECS health + CloudWatch; keep
   Vercel targets noted for instant rollback.
Do NOT merge PR #265, enable workers, or enable email/collection as part of this.

Open items for the user: (a) lower www/apex TTL + confirm apex rollback target;
(b) decide the 2 identifiable `agent_events` test rows (leave / delete via
Supabase SQL / authorise a scoped service-role delete — held per rule 7 as a
direct production write); (c) choose the cutover window.

## AWS read-write verification + CAA finding — 21 October 2026

Image `b5e538c` (adds SEO fix: any non-canonical host, incl. aws-preview and the
raw ALB, is now `noindex` even in production posture; only www/apex are
indexable). Built via GitHub Actions and deployed to the HA service (2 tasks).

TEST-MODE verification (`test_mode=true`): `/` 200, `X-Robots-Tag noindex`,
`robots.txt Disallow: /`, canonical=aws-preview, security headers present,
`/api/products` 200, `/api/agent/briefing` 401 (clean auth gate), Eve
`/eve/v1/info` 200.

CONTROLLED READ-WRITE test (`test_mode=false`, APP_ENV=production,
SUPABASE_READ_ONLY=false; retailer collection + outbound email + workers stayed
DISABLED; QUEUE_BACKEND=vercel): against production Supabase via the ALB —
- `POST /api/subscribe` (test email `aws-migration-test+20261021093932@supermarket.ie`)
  -> 200 `{success, verification_required}`. Email suppressed by the guard (no
  real send). Wrote an `agent_events` row (`verification_email_sent`). No
  subscriber row created (verification link not followed), so no customer record.
- `POST /api/contact` (name "AWS Migration Test", msg marked safe-to-delete)
  -> 200. Email suppressed. Wrote an `agent_events` row.
- `POST /api/revalidate` with no secret -> 401 (REVALIDATE_SECRET loaded, route live).
- noindex remained ON in production posture (SEO fix verified); retailer worker
  route still 503 blocked; catalogue `/shop` 200.
After testing, returned the service to `test_mode=true` (read-only) — confirmed
APP_ENV=preview, SUPABASE_READ_ONLY=true, rollout COMPLETED, 2 tasks.

TEST RECORDS CREATED (await cleanup decision — app is read-only so cannot self-
delete; deletion is a direct production write held per authorisation rule 7):
  * `agent_events` row from subscribe: event_type `verification_email_sent`,
    session_id = the sign_in session, metadata source `sign_in`. (~1 row)
  * `agent_events` row from contact: identifiable test name/email/message.
No customers, trusted prices, mappings, or retailer data touched.

CAA finding (production cert CAA_ERROR): apex `supermarket.ie` has NO CAA
(unrestricted — Amazon may issue; apex SAN validated). `www.supermarket.ie` is a
CNAME to Vercel `e2ae0df6f59fc39f.vercel-dns-017.com`, whose CAA authorises only
globalsign/sectigo/letsencrypt/pki.goog — NOT Amazon. Per RFC 8659 the CNAME
target's CAA governs `www`, and that zone is Vercel-controlled, so NO record in
the Register365 zone can authorise Amazon for `www` while `www` remains a CNAME
to Vercel. The `www` cert can only issue once `www` is repointed off Vercel (at
cutover). At cutover, add at the apex (preserving Let's Encrypt):
  `supermarket.ie. CAA 0 issue "amazonaws.com"`
  `supermarket.ie. CAA 0 issue "letsencrypt.org"`
Production cert `cebaa35e` (www+apex) is requested and waiting; apex validates,
www blocked until the above. (Earlier `amazon.com` guidance corrected to the
ACM-correct `amazonaws.com`.)

## AWS preview operational (website + Eve agent) — 19 October 2026

Branch `infra/aws-migration` (PR #265, still DRAFT — not merged). The website and
Eve agent now run on AWS ECS Fargate in account `Supermarket-Prod` (611622961299),
eu-west-1, reading the EXISTING production Supabase. This is a pre-cutover TEST
deployment; no production DNS, Supabase data, or Vercel config was changed, and
all AWS background workers/retailer collection/email remain disabled.

Verified live via the ALB (Host `aws-preview.supermarket.ie`, valid HTTPS/TLS1.3):
`/` 200, `/terms` 200, `/eve/v1/info` 200 (agent proxied), `/api/products` 200
returning 127 real products from production Supabase; HTTP 80 → 301 HTTPS;
`X-Robots-Tag: noindex,nofollow` and `robots.txt Disallow: /` (preview not
indexable). ECS task RUNNING+HEALTHY, ALB target healthy. No email/worker/write
activity in logs.

Posture (ECS task env): `APP_ENV=preview`, `SUPABASE_READ_ONLY=true` (writes
blocked in-app for website AND Eve agent clients), `DISABLE_RETAILER_COLLECTION
=true`, `DISABLE_OUTBOUND_EMAIL=true`, all `*_WORKER_ENABLED=false`,
`QUEUE_BACKEND=vercel`. Image `cd9963c` (built+pushed by GitHub Actions →
ECR `smie-prod` via OIDC role scoped to the protected `aws-prod` environment).

HA upgrade (cutover-readiness, 19 Oct): service now runs **2 tasks across
eu-west-1a + eu-west-1b**, both HEALTHY, both ALB targets healthy. Target-tracking
**autoscaling** enabled (min 2, max 6; CPU 60% + ALB 800 req/task). Zero-downtime
rolling deploys: `deployment_minimum_healthy_percent=50`, max 200%, **deployment
circuit breaker with auto-rollback**. Target-group `deregistration_delay=30s`.
Idle utilisation measured: CPU ~1%, memory ~24% of 2 GB — 1 vCPU/2 GB is
comfortably sized. Second task adds ~$35/mo (running total ~$93–101/mo).

Cutover readiness — REMAINING before production go-live (Plan A):
1. Fix `www`/apex CAA so Amazon can issue (add `amazon.com` to the CAA, or remove
   the Vercel-flattened CAA on the www CNAME target). Production DNS change.
2. Re-request + validate the `www`+apex ACM cert; repoint the HTTPS listener to it.
3. Rebuild image with `NEXT_PUBLIC_SITE_URL/BASE_URL=https://www.supermarket.ie`,
   set `test_mode=false` (read-write production), apply.
4. Verify REAL journeys in production posture on the test host (sign-in with an
   existing session, build a shop, an agent conversation, a write).
5. Lower www/apex DNS TTL ~24h ahead; then cut www/apex → ALB (approval-gated);
   keep Vercel targets noted for instant rollback.

Infrastructure (Terraform, S3 backend `smie-prod-tfstate-611622961299`):
ECR, VPC (10.42.0.0/16, 2 public + 2 private subnets), ALB
`smie-prod-alb-48303444.eu-west-1.elb.amazonaws.com`, HTTPS listener, ECS
cluster `smie-prod-cluster` + service `smie-prod-svc` (1 Fargate task,
1 vCPU/2 GB), IAM exec/task roles, CloudWatch `/ecs/smie-prod`. The 8 production
credentials were transferred Vercel→AWS Secrets Manager (`smie-prod/*`), verified
byte-exact incl. `MAGIC_LINK_SECRET` (so sessions survive cutover). Est. cost
~$58–66/mo.

Key findings / decisions:
- ACM 3-name cert (`www`+apex+`aws-preview`) FAILED `CAA_ERROR`: `www.supermarket.ie`
  is a CNAME to Vercel whose CAA authorises sectigo/globalsign/letsencrypt/pki.goog
  but NOT amazon.com. apex and `aws-preview` validated. Worked around with a
  single-name ISSUED cert for `aws-preview.supermarket.ie` (`cca36c0b`). The
  `www`/apex cert is a cutover-time concern (move `www` off Vercel, or add
  `amazon.com` to the CAA then).
- Fixed a container bug: Eve server crashed with EACCES creating `/app/.eve`
  (non-root `node` user vs root-owned `/app`); Dockerfile now pre-creates and
  chowns `/app/.eve` + `/app`.
- Vercel Queues/Cron have no customer-facing dependency; SQS/EventBridge
  replacements exist in the branch but are provisioned OFF (`enable_workers=false`).

Remaining to make `https://aws-preview.supermarket.ie` publicly resolvable:
add ONE DNS record at Register365 — `aws-preview` CNAME →
`smie-prod-alb-48303444.eu-west-1.elb.amazonaws.com` (does not touch www/apex/
production). Production cutover (www/apex → ALB) and enabling AWS workers are
later, separately-approved steps.

## Structured identity contradiction guard — 11 October 2026

Final review extended exact-match gates to the newly retained structured
variant, flavour, formulation and pack-count attributes. Identical titles must
not conceal contradictory source attributes. Non-GTIN manufacturer-code
corroboration now cross-checks both original proofs; supplemental GTIN evidence
must also support the retained title, not only the SKU. These are read-only
identity holds; they do not change prices, mappings or collection rules.
The frozen audit has no original SuperValu/Dunnes response rows, so its 252/45
counts are unchanged. Regression coverage includes identical titles with
conflicting original structured flavours and counts.

## Verified matching release and migration history — 11 October 2026

PR #262 merged as `18e08fa`; required CI passed 566 tests plus the 16-test
behavioural gate, all TypeScript checks, lint (zero errors, 22 existing warnings)
and build. Production was verified READY at exactly that commit, deployment
`dpl_D4vB5siLvN4vKRvma7AN3RSqFpmJ`, and the homepage returned HTTP 200.
Both new migrations are applied. Supabase records their actual versions as
`20261011113227_retailer_identity_responses` and
`20261011114913_manufacturer_brand_claims`; repository filenames and migration
tests are aligned to those applied IDs to prevent accidental reapplication.
This follow-up changes filenames/test references only, not SQL contents.

The 11:50 UTC read-only check confirmed 22 brand claims, zero original peer
responses accumulated so far, 341/1,268/919 fresh Tesco/SuperValu/Dunnes prices,
zero Tesco renewals due, 285 due 12 October and 56 due 13 October, with five
unresolved requests held. Mapping identity fields match the frozen audit snapshot
(digest `ea6e911672bd91292c77db965378af32`). No price/mapping/gate writes were made.
The final audit is 252 provisional >=2-store groups, including 45 triples and
31 triples with three fresh prices; zero independently captured triples.

## Manufacturer matching scale follow-up — 11 October 2026

PR #261 merged after required CI passed (552 tests, behavioural gate, typechecks,
lint and build). The original-response migration is applied with RLS, no browser
read privileges and no service update/delete privileges. Production is READY at
`cf21e92`, deployment `dpl_4YHbts52KZmuNdEnt4rnUPoaiCVG`. At 11:35 UTC the new
table had zero rows: source retention is deployed, historical verification is not
backfilled. Tesco remains 341 fresh, zero renewals due and five unresolved holds.

This follow-up adds Supabase-backed versioned brand claims, an unresolved-brand
review queue, separate private-label/exclusive-manufacturer classes, strict pack
normalisation, original-body corroboration with GTIN or manufacturer product code,
and four-way bounded structured inference. Twenty-two primary-source claims seed
portfolio/alias recognition. No catalogue/mapping/price approvals are changed.

On the unchanged 09:28 available-catalogue snapshot, eligible valid-URL identities
increase Tesco 2,474→2,679, SuperValu 982→1,110, Dunnes 503→563 (+393). Recorded
exact groups across >=2 retailers increase 225→252; three-retailer groups 39→45,
of which 31 have three fresh prices. Independently captured triples remain zero.
Brand-only ablation is 246/44, deterministic-only is 229/40. Specific URL/title
pack disagreement is held, while lossy decimal slugs (1.5L→1-5l) are not treated
as contradictory measurements. Counts are provisional, not estimated
whole-retailer assortment or independently verified matches.

A 26-case primary-source diagnostic has 14 positive and 12 negative cases, with
12 accepted, zero false acceptances and two positive cases held. It is targeted,
not independently dual-rated, and cannot establish population false-match risk.
Dunnes 100739964 is independently published as 3x225g despite retained 225g title;
keep its mapping repair separate. Local provider credential is unavailable (the
provider key exists in Vercel); no secret was retrieved, no live model calls made,
no inference cost or validated live yield claimed. See docs/branded-intersection.md.

## Original retailer identity retention — 11 October 2026

PR #260 was reviewed against the main ruleset (required validate, resolved
threads, squash; no required human approval), merged as `f92e4bc` and verified
on www.supermarket.ie: production deployment `dpl_4soRkpbG3frZsDobjz1rVuSyctPx`,
READY, exact main SHA. At 11:14 UTC there were 341 fresh Tesco observations,
zero renewals due and five unresolved request holds. First renewal remains
12 October 10:28:30 UTC. Existing Tesco gates/schedules were not changed.

This follow-up retains original decoded HTTP bodies from successful normal
SuperValu/Dunnes refreshes in private append-only `retailer_identity_responses`.
It adds no retailer requests, schedules, mapping approval or price rules.
Source nodes must independently supply the selected SKU and title. Retention
runs after successful price finalization; storage failures are logged without
replaying that completed operation. Listing responses remain listing evidence.
Hashes are database-computed over original decoded UTF-8, never assembled
metadata. The source adapter reparses and hashes retained bodies before use.
No historical receipt backfill is permitted. Browser roles have no table access.
Migration must precede worker release; until both are deployed, this is prepared
capability, not evidence that any historical product has been independently captured.

## Branded intersection audit proposal — 11 October 2026

GitHub main and production were verified at merged `1979aaa` (PR #258), Vercel
READY. A read-only full available-catalogue audit covers 2,462 canonical products,
7,381 Tesco/SuperValu/Dunnes mappings and 3,968 retained Tesco SKUs. Nominal
three-store associations and non-own-brand flags are not verified identity.
Sourced brand ownership, explicit pack/variant checks and retailer SKU evidence
must establish identity independently of the canonical associations.

This branch adds an offline deterministic evaluator, private JSON/CSV proposal
outputs, source-evidence intake and a bounded Anthropic inference interface.
Original SuperValu/Dunnes response bodies are not retained in the audited data;
refresh-attested title matches remain category B pending independent capture.
Only independently captured evidence at all three stores enters category A.
No provider credential was available in this audit session, so live inference
was not run. Fixture inference must never be reported as live model results.
See `docs/branded-intersection.md` for commands, evidence tiers and rollout.

Production rechecked at 09:55 UTC: 341 fresh trusted Tesco observations, 1,268
SuperValu and 919 Dunnes; the mapping identity digest was unchanged throughout
the chunked export and final check. Zero Tesco renewals are currently due; 285
become due on 12 October from 11:28:30 Irish time and 56 on 13 October. First
expiry remains 15 October 11:28:30. Five unknown requests (four products, one
listing) remain held. No active lease/cooldown; the supervised workspace egress
remains disabled between approved runs. Renewal takes priority over discovery.
No mappings, prices, gates, checkpoints or scheduler were changed by this work.

## Tesco identity/acquisition handoff proposal — 11 October 2026

Production verified at 06:42 UTC: 341 fresh trusted Tesco prices, 171 fresh
three-retailer comparisons, five preserved unknown requests, no active lease or
cooldown, and zero renewals currently due. First renewal is 12 October 11:28:30
Irish time; 285 due on 12 October and 56 on 13 October. Earliest expiry is
15 October 11:28:30. Production remains merged main `5e0d88a`, deployment READY.

This branch proposes consistent unit-word normalization, narrowly bounded
direct-product structured quantity fallback, and an explicit completed-acquisition
handoff in the supervised expansion runner. No renewal mode, production mapping,
canonical record, original evidence timestamp or pricing policy was changed.
A production read-only dry-run selected Avonmore Protein Milk Vanilla 1L (308465836)
and Birds Eye Petits Pois 450g (294076621) from their original checkpointed evidence
and current peer mappings. No Tesco request or trusted-price write was made.
Both are eligible under this proposed code, not yet enabled in production.

See `docs/tesco-acquisition-handoff.md` for evidence requirements, review boundary,
duplicate prevention, commands and retained limitations. Do not merge/deploy or
retry checkpointed requests merely to demonstrate the proposal. PR #256 remains
unapproved and unexecuted; all five unknown outcomes remain held.

**Last updated:** 29 September 2026

> **READ THIS FIRST BEFORE STARTING SUPERMARKET.IE DEVELOPMENT.**
>
> This file is the canonical technical/strategic project memory. Do not infer current project state solely from chat history or an old handoff prompt. Inspect referenced code, PRs, branches and specialist docs before changing implementation.
>
> Update this file whenever a material architecture decision, experiment, integration, production change or retailer-execution finding occurs. Never place credentials or secret values here.

## 1. North star

Supermarket.ie should become **Ireland's retailer-neutral AI grocery and household shopping infrastructure**.

Target flow:

`Household intent → Shopping Capability Layer → basket → retailer execution → retailer checkout`

Supermarket.ie owns household understanding, shopping intent, product/ingredient intelligence, cross-retailer reasoning, basket construction, retailer selection, transaction origination and eventually rewards/referrals/AI-agent distribution.

Retailers initially remain merchant of record and own checkout, payment, picking and fulfilment.

Supermarket.ie is **not primarily a price-comparison website**. Long-term promise: **"the service that runs your household shop."**

## 2. Shared Shopping Capability Layer

PR #20 merged to `main` on 18 August 2026.

Merge commit: `715889a9e61d4fb7293e9691491cdd5caeb98c52`

Architecture moved from:

`Eve tool → business logic`

toward:

`Shopping Capability Service → Eve / website / API / MCP`

Shared code under `src/lib/shopping/**` includes contracts, catalogue/product resolution, retailer offers, household context, basket construction, retailer preferences, store totals, whole-basket comparison and household-shop preparation/replenishment reasoning.

Target external capabilities include `find_product()`, `get_household_context()`, `prepare_household_shop()`, `build_basket()`, `compare_shop()`, `handoff_to_retailer()` and `record_shop_outcome()`.

**Do not rebuild this layer before inspecting current `main`.**

## 3. Immediate retailer-execution milestone

`prepare_household_shop → retailer basket → populated retailer trolley → shopper checkout`

Desired UX:

1. Eve prepares the household shop.
2. Shopping Capability Layer compares retailer fulfilment/price.
3. Shopper chooses a retailer.
4. Shopper explicitly selects **Shop this basket**.
5. Retailer trolley is populated where actually supported.
6. Shopper reviews delivery/collection and pays retailer directly.

Supermarket.ie must not handle retailer passwords, payment credentials or retailer session tokens merely to populate a cart.

**Product requirement: no browser extension.** The shopper may authenticate directly with the retailer, but Supermarket.ie must not require an extension as part of normal checkout.

## 4. Retailer status

| Retailer | Current understanding | Truthful status |
|---|---|---|
| SuperValu | Instacart Storefront; strong SKU/URL/store mapping; store-scoped single + bulk cart operations understood; anonymous cart disabled; OIDC login required | `product_links` today; authenticated cart mechanics understood but no acceptable browser-only/no-extension execution path yet |
| Dunnes | **Instacart Storefront**; production refresh uses `storefrontgateway.dunnesstoresgrocery.com/api`, store `258`; mapped SKUs/rsid URLs; `/api/stores/258/cart` exists and allows GET/POST; unauthenticated GET returns 401 | Cart resource and auth boundary proven read-only; exact authenticated add payload still to be confirmed, but architecture strongly converges with SuperValu |
| Tesco | Existing retailer data plus extensive prior Pepesto work, including checkout-protocol and 3-product basket session tests | **Prior basket-handoff work exists and must be recovered before any new Tesco implementation** |
| Aldi | Catalogue/pricing pipeline; no equivalent online grocery checkout target established | No transaction adapter currently |

See `docs/retailer-execution.md` for detailed findings.

## 5. SuperValu handoff — PR #21

Branch: `agent/retailer-handoff`

Draft PR #21 established:

- shared `RetailerAdapter`
- retailer registry
- SuperValu adapter
- basket-item mapping
- selection of SuperValu alternatives
- quantity preservation
- SKU/product identity
- direct product URLs
- safe-domain validation
- complete/partial/missing mapping states
- tests

It intentionally reports `product_links`; it does **not** claim trolley population.

PR #21 predates many later `main` commits. Preserve its architecture/findings; do not merge blindly.

## 6. SuperValu cart findings — 29 August 2026

Live Storefront inspection established:

- SuperValu uses Instacart Storefront.
- `rsid` is retailer-store context.
- Cart is store-scoped.
- Add uses `POST stores/{retailerStoreId}/cart`.
- Add payload includes SKU, quantity, catalog source and shopping-mode ID.
- Client exposes single and bulk add operations (`AddProductLineItemToCart`, `AddProductLineItemsToCart`).
- Quantity update uses `SetLineItemQuantity`.
- Delivery/collection slot is not required merely to build/review cart.
- Live config has `anonymousCart: false`.
- Logged-out Add redirects into SuperValu auth.
- OIDC auth references include `sts.supervalu.ie`.

Conclusion: bulk trolley population is technically straightforward **inside an authorised SuperValu shopper context**. The blocker is execution/auth context, not product mapping.

### Rejected extension route

Branch `agent/supervalu-browser-bridge-poc`, draft PR #56, proved a browser-side Add-to-Trolley model but required a Chrome extension.

**Do not merge PR #56 as mainstream UX.**

A normal supermarket.ie page cannot manipulate an authenticated `shop.supervalu.ie` tab because of browser same-origin/security boundaries. Do not seek brittle bypasses.

## 7. Dunnes cart findings — 29 August 2026

### Important correction

Do **not** describe current Dunnes grocery as a separate Wynshop execution surface. Current production code and live retailer URLs show that Dunnes is using **Instacart Storefront infrastructure**.

Production code explicitly uses:

- gateway: `https://storefrontgateway.dunnesstoresgrocery.com/api`
- retailer store ID: `258`
- site: `https://www.dunnesstoresgrocery.com`
- shopping mode: `22222222-2222-2222-2222-222222222222`
- search path: `/api/stores/258/search`
- headers including `x-site-host`, `x-site-location`, `x-correlation-id`, `x-shopping-mode`

Mapped Dunnes `store_products` already contain stable numeric `store_sku` values and store-scoped `rsid/258` URLs.

### Read-only cart probe

Branch: `agent/dunnes-cart-probe`

A read-only Vercel-side probe used the same headers/transport as the production Dunnes refresh. It performed no login, no POST and no cart mutation.

Results:

- production-style `/api/stores/258/search`: **HTTP 200**
- `OPTIONS /api/stores/258/cart`: **HTTP 405**, with `Allow: GET, POST`
- unauthenticated `GET /api/stores/258/cart`: **HTTP 401**

This proves:

1. Dunnes has a store-scoped Storefront cart resource at `/api/stores/258/cart`.
2. The cart resource supports POST mutations.
3. The cart is authentication/session-bound rather than a freely writable server-side guest cart.
4. Dunnes and SuperValu now appear to share the same underlying Instacart Storefront execution family, so a shared Storefront execution engine is preferable to duplicating retailer-specific cart logic if/when authenticated execution is solved.

Exact Dunnes POST domain-model/body has **not yet been sent or inferred as proven**. Do not mutate a Dunnes cart merely to discover it. First exploit the common Storefront architecture/public client behaviour or Pepesto protocol evidence.

The temporary one-shot GitHub probe workflow was removed after the test.

## 8. Pepesto — EXISTING INTEGRATION AND CHECKOUT WORK, DO NOT REDISCOVER

This is a critical historical area that was previously lost between chats.

Existing branch: `pepesto-tesco-adapter`

Historical adapter: `src/lib/pepesto-tesco.ts`

API base used: `https://s.pepesto.com/api`

### Credential architecture

Historical server-side code gets the Pepesto credential via:

`supabaseAdmin.rpc('get_pepesto_api_key')`

and sends it as a Bearer token.

Established access path:

`Supermarket.ie server → Supabase get_pepesto_api_key() → Pepesto API`

Do not search for, print or expose the secret value.

### Phase 1 — Tesco search/retrieval

Earlier Pepesto work used `/credits`, `/search` and `/retrieve` for Tesco product discovery/pricing because direct Tesco scraping was problematic.

### Phase 2 — Tesco basket / checkout-protocol work

**Do not describe the prior Pepesto work as search/retrieval only.**

On 21 August 2026 we explicitly investigated how Pepesto creates a Tesco basket and began reproducing that approach for Supermarket.ie handoff.

Repo history includes commits such as:

- `add one-time Pepesto checkout protocol test`
- `add three-product Pepesto checkout protocol test`
- `schedule three-product Pepesto checkout protocol test`
- `add one-time Pepesto checkout continuation`
- `add one-time Pepesto checkout recovery turn`
- `add fresh recorded Pepesto checkout session`
- `schedule fresh Pepesto checkout recording`

The three-product test implemented:

`/products` with exact Tesco preferred URLs → exact matches → Pepesto session tokens → `/session` with quantities → Pepesto session ID → `/checkout` → record protocol instruction → continue `/checkout` on the same session`

The checkout protocol parser explicitly inspected:

- `load_page`
- `await_element`
- `run_js`
- `prompt_user_action`
- `await_js_out_change`
- `done`

Historical Supabase records still include session/checkout metadata. One known session is `76a090b1-f7f9-437d-b505-2b996f00718a`; later continuation/recovery checkout calls were charged €0.00. Do not create a new paid session merely to rediscover this protocol.

### Pepesto public runtime boundary — 29 August 2026

Pepesto's current public docs confirm `/checkout` is a turn-by-turn browser-driving protocol. A compatible client must be able to load retailer pages, run server-provided JS, wait for DOM state and prompt the shopper.

Pepesto's hosted Agent-to-Cart/MCP route is free to initiate, but the actual consumer checkout handoff goes into the **Pepesto mobile app**. On desktop it shows a QR code and asks the user to continue on the phone. Pepesto says the app runs the checkout loop and then redirects to the retailer cart/login page.

Pepesto's iframe/dockable UI can host its basket-review UI, but current public documentation says the actual checkout-driving step moves into the Pepesto mobile app. Therefore **Pepesto has not revealed a normal browser-only cross-origin trick that supermarket.ie can simply copy**.

This validates our own browser-origin analysis: the hard part is executing inside the retailer-authenticated context. Pepesto solves that with a controlled client runtime (mobile WebView/app; their API also cites browser extensions or Playwright as examples).

### Pepesto strategic role

Preferred role if used:

`Shopping Capability Layer → PepestoExecutionAdapter → retailer execution`

Supermarket.ie should continue to decide household needs, products, quantities, retailer comparison and recommendations. Pepesto should not replace our shopping intelligence.

However, because the user experience must not require a browser extension and ideally should remain Supermarket.ie-led, continue studying/reproducing the underlying retailer Storefront operations before adopting Pepesto's mobile-app handoff as the primary UX.

## 9. Retailer-selection UX

After basket preparation, show retailer-neutral fulfilment/price options, for example:

- SuperValu — X/Y items — approx. €A
- Dunnes — X/Y items — approx. €B
- Tesco — X/Y items — approx. €C

Supermarket.ie may recommend based on fulfilment, price and household preferences, but the shopper chooses.

Only show **Shop this basket** as true trolley population where it has actually been proven. Never claim `authenticated_cart` merely because mappings or protocol instructions exist.

## 10. Transaction instrumentation

Target events:

- `basket_prepared`
- `retailer_selected`
- `handoff_started`
- `handoff_items_mapped`
- `retailer_trolley_prepared`
- `retailer_checkout_opened`
- `purchase_confirmed` only where legitimately observable

Never emit `retailer_trolley_prepared` unless the retailer trolley was actually populated.

Long-term leverage should include retailer-attributable GMV.

## 11. Current branches / PRs requiring awareness

### PR #21 / `agent/retailer-handoff`
Original SuperValu `RetailerAdapter` / `product_links` handoff. Valuable but stale relative to current main.

### PR #56 / `agent/supervalu-browser-bridge-poc`
Extension-based SuperValu proof. Experimental only; not mainstream product direction.

### `agent/dunnes-cart-probe`
Read-only Dunnes gateway/cart discovery branch. Confirmed Storefront cart path/auth boundary. One-shot workflow removed after test. Do not treat as production implementation.

### `pepesto-tesco-adapter`
Historical Pepesto Tesco work covering **both product retrieval and checkout/basket-protocol investigation**. Inspect before new Pepesto/Tesco handoff work.

## 12. Strategic guardrails

- Do not turn Supermarket.ie back into primarily price comparison.
- Do not build Supermarket.ie-owned grocery fulfilment at this stage.
- Do not become merchant of record initially.
- Do not make marketplace/vendor onboarding a prerequisite for proving transactions.
- Do not require retailer commercial agreements where a legitimate technical handoff exists.
- Do not circumvent retailer security controls.
- Do not make the business dependent on bypassing anti-automation/security protections.
- Do not handle retailer payment credentials.
- Do not capture/replay retailer passwords/session tokens merely to populate carts.
- Do not require consumer browser extensions.
- Do not use hidden sponsored recommendations.
- Do not claim an execution state that has not happened.

## 13. Current recommended next sequence

1. Read this file and `docs/retailer-execution.md` before retailer work.
2. Treat Dunnes and SuperValu as likely members of a common **Instacart Storefront execution family**, not completely separate checkout integrations.
3. Recover the most detailed historical Tesco Pepesto checkout instructions/results available from repo history and `scrape_runs`.
4. Continue zero-credit inspection of public Pepesto and Instacart client/runtime behaviour for retailer-specific execution details.
5. Determine whether a legitimate browser-native authenticated Storefront handoff exists; do not seek same-origin bypasses.
6. If a retailer-specific Pepesto session becomes the only way to reveal a decisive missing instruction, tell the user before spending credits and keep the test minimal.
7. Bring the chosen execution method behind the current Shopping Capability Layer / retailer adapter interface.
8. Add transaction attribution events.
9. Connect proven handoff to Eve with explicit shopper approval.
10. Only then expose the same primitive through API/MCP.

## 14. Documentation discipline

For every material Supermarket.ie development session:

1. Read `PROJECT_STATE.md` first.
2. Inspect current `main` and referenced branches/PRs.
3. Read relevant specialist docs.
4. Do the work.
5. Update documentation in the same workstream when findings/decisions change.
6. Record abandoned approaches as well as successful ones.
7. Never put secrets, tokens, passwords, customer credentials or payment data into project-state documents.

## 15. Decision log

- **2026-08-18 — Shared Shopping Capability Layer established (PR #20).** Reusable shopping logic becomes the architectural core.
- **2026-08-18 — SuperValu selected as first retailer-handoff adapter (PR #21).** Truthful `product_links` handoff created while cart execution remained unproven.
- **2026-08-21 — Pepesto Tesco checkout protocol investigated.** Three-product session, checkout instruction and continuation/recovery work were performed; this was the start of basket-handoff implementation, not merely search/retrieval.
- **2026-08-29 — SuperValu cart mechanism established.** Bulk cart operation understood; authenticated execution remains the blocker.
- **2026-08-29 — Browser-extension requirement rejected.** No-extension is a product requirement.
- **2026-08-29 — Pepesto prior work rediscovered.** Historical execution work must be recovered before new retailer reverse engineering.
- **2026-08-29 — Dunnes confirmed as Instacart Storefront execution.** Production gateway/search works at store 258; cart resource allows GET/POST and returns 401 without authentication. Consequence: design toward a shared Storefront execution engine for Dunnes/SuperValu rather than duplicate retailer-specific cart plumbing.
- **2026-08-29 — Pepesto public runtime boundary clarified.** Free MCP/list handoff still finishes through Pepesto's mobile app/WebView; no browser-only cross-origin shortcut has been identified.
- **2026-08-29 — Repository documentation is canonical project memory.** Future sessions must read and maintain these docs.
- **2026-09-18 — Signed-in Home visual direction modernised.** The forest-green Home banner and narrow dashboard stack were replaced with a wider consumer shopping workspace. The agent is the dominant pale-mint patterned surface on a neutral-stone page, while the current shop is a crisp-white live companion and household insights use lighter, purpose-specific cards. Green is reserved for actions and positive state rather than large decorative banners; conversation persistence and fresh-start behaviour remain unchanged.

## 16. Trusted pricing architecture and current state

The pricing identity chain is `products` (canonical catalogue identity) →
`store_products` (retailer mapping) → append-only `price_observations` →
`trusted_retailer_offers` → `latest_prices`.

`latest_prices` is the fail-closed consumer boundary used by the website,
shopping agent, product pages, comparisons, list generation, basket repricing,
deals and household insights. Consumers must not fall back to raw observations
when it is unavailable or empty.

A live price requires a resolved retailer mapping, non-empty retailer SKU and
name, positive price, approved provenance and an observation no more than seven
days old. SuperValu search-result URLs are excluded. Wrong mappings and stale
prices are worse than missing prices; plausible alternatives must never be
silently substituted for exact products.

Promotion truth rule: `on_promotion` is retailer evidence, not proof of a
monetary saving. A confirmed shopper-facing saving requires
`was_price > price`. Retailer-marked offers without a previous price may be
described as such, but must not be given an invented before price or claimed
percentage saving.

Production snapshot on 6 September 2026:

| Retailer | Mapped | Live trusted | Coverage | Retailer-marked | Confirmed savings |
|---|---:|---:|---:|---:|---:|
| Tesco | 2,461 | 397 | 16.1% | 132 | 0 |
| Dunnes | 2,460 | 827 | 33.6% | 189 | 189 |
| SuperValu | 2,460 | 1,148 | 46.7% | 64 | 64 |
| **Total** | **7,381** | **2,372** | **32.1%** | **385** | **253** |

There were 1,821 canonical products with at least one live retailer price, 503
with at least two, and only 48 with all three main retailers. These figures are
a dated snapshot and must be queried again before decisions.

Refresh selection should prioritise never-observed → stalest → freshest, with
usage-aware priority for products shoppers request. Transport failures and
product-identity failures must remain separately observable.

Retailer specifics:

- **Tesco:** uses Pepesto `/search` with exactly one product per independently
  attributable session. Accept
  only an exact Tesco SKU in the returned product URL. The synchronous
  `/products` route was tested and is unsafe as the primary refresh because it
  can generalise branded queries. Pepesto currently returns current price,
  promotion flag and sometimes percentage, but no validated Clubcard label or
  explicit previous price. Do not derive a previous price until arithmetic,
  rounding and history checks have been approved. Balance after the September
  500-product run was €12.16; verify before every paid run. Paid submissions
  are enabled by an explicit owner-authorised manual dispatch, `CRON_SECRET`,
  the daily spending cap and a live balance check—not by a persistent Vercel
  enable/disable flag. There is no automatic paid submission schedule.
  Do not estimate Pepesto spend from a hard-coded tariff. On 6 September a
  100-product/ten-search run reduced the balance from €12.16 to €0.16 despite
  the previous €0.32-per-search assumption. Record credits before and after
  submission and report only the observed balance difference as actual cost.
- **Dunnes:** direct storefront API; prefer exact stored SKU and validate name,
  product signals and pack identity. Scheduled Monday/Thursday 05:10 UTC,
  target 1,000.
- **SuperValu:** direct `/product/` pages; reject search-result mappings and
  validate name/pack identity. Generic promotion CSS in shared page chrome is
  not promotion evidence. Unsupported flags were cleared in production on
  6 September. Scheduled Monday/Thursday 05:20 UTC, target 1,000.

Latest run health at this snapshot: Tesco 397/500 exact matches and 103
rejections; Dunnes 738/1,000 extracted and degraded; SuperValu 828/1,000
extracted and degraded.

PR #62 (`Fix promotion trust and Tesco retrieval`) was merged and deployed to
production on 6 September 2026 at commit
`dca0c9db46af1dfe65003b9838d2ce7b0047ec6e`. It makes shopper-facing deals and
agent promotion tools require confirmed savings, fixes the SuperValu parser,
enforces exact-SKU Tesco matching, repairs manual Tesco dispatch, and adds a
ten-minute no-cost retrieval schedule. Paid Tesco submissions remain manual,
balance-aware and capped.

## 17. Active project monitoring

- **Supermarket.ie Update:** hourly condition watch for meaningful production-
  readiness changes. This is the source of the useful supermarket health/status
  notifications the user has been receiving.
- **Grocery Market Watch:** daily condition watch for material external grocery
  marketplace, retailer-onboarding, pricing and product-data developments.

## 18. Next pricing priority

Increase trusted fresh-price coverage without weakening identity standards or
exhausting Pepesto credit. Begin by measuring the overlap deficit by canonical
product and shopper usage, then prioritise work that adds the most two-retailer
and three-retailer coverage per request/euro.

### Coverage strategy and operating plan

Refresh selection should use this priority order for exact, resolved mappings:

1. the target retailer currently has no trusted live price;
2. the product has appeared in `list_items`, ordered by usage occurrences and
   quantity;
3. the product already has trusted live prices at other main retailers, so the
   refresh completes three-store and then two-store comparisons;
4. the mapping has never produced an observation;
5. the existing observation is stalest.

Fresh target-retailer rows remain eligible as lower-priority maintenance. A
missing/blank retailer SKU is not executable refresh work and must be sent to a
mapping/discovery workflow instead of consuming a price request.

Roll out coverage improvement in measured tranches:

1. refresh resolved Dunnes and SuperValu overlap gaps first because their
   direct transports do not consume Pepesto credit;
2. discover missing direct-retailer mappings, prioritising shopper demand;
3. run Tesco only after explicit manual approval, checking the live balance and
   any authoritative Pepesto quote available for that specific run; never
   invent or hard-code an expected cost, and never schedule or automatically
   start a paid submission;
4. protect high-demand staples from ageing out by keeping the same selector in
   scheduled Monday/Thursday direct-retailer refreshes;
5. only broaden to low-demand one-store products after high-demand and overlap
   gaps are materially reduced.

Baseline targets from the 6 September snapshot are: products with at least two
live retailers from 503 to 750; all three from 48 to 150; demanded products
with at least two retailers from 70/626 to 250; and, among the top 100 demanded
products, at least 80 with two retailers and 40 with all three. Re-query these
metrics after every tranche; do not treat the targets as evidence that coverage
has already improved.

Decision-log additions:

- **2026-09-06 — Promotion truth tightened.** Retailer flags and confirmed
  monetary savings are distinct; `was_price > price` is required for a saving.
- **2026-09-06 — SuperValu promotion contamination corrected.** Generic shared
  promotion classes had marked ordinary products; unsupported live flags were
  cleared without changing prices.
- **2026-09-06 — Tesco exact-SKU Pepesto rule confirmed.** Current prices are
  accepted only for the exact mapped Tesco SKU; no inferred Clubcard before
  price is approved.
- **2026-09-06 — Coverage strategy approved.** Rank exact resolved refreshes by
  missing target-store coverage, shopper demand, cross-retailer overlap,
  never-observed status and staleness. Use free direct-retailer requests first.
  Tesco/Pepesto paid submissions are manual-only: never schedule them, and
  confirm the live balance and any authoritative Pepesto quote for every
  approved run, then record the observed cost.
- **2026-09-06 — Pepesto cost assumption invalidated.** A ten-search run cost
  €12.00 rather than the hard-coded €3.20 estimate. Cost controls and reporting
  must use observed before/after credit balances; no fixed Pepesto tariff may
  be presented as authoritative.

## 19. Household-agent runtime and guest planning

The homepage agent uses the Eve runtime (`agent/**`) for both guests and signed-
in users, with Claude Sonnet 5 and the instructions in
`agent/instructions.md`. Guest versus signed-in status changes the tools and
household data available; it should not change the agent identity.

The homepage permits two guest user turns. After a complete first answer it
may show a relevant inline signup invitation while leaving the second turn
available. A persistent action such as watching or monitoring gates
immediately. For an underspecified complete-household-shop request, Eve may use
the first response for one consolidated clarification covering household
composition, approximate budget and essential dietary requirements. The second
turn must complete the shop using explicit reasonable assumptions for anything
omitted; there must be no further clarification loop.

Homepage continuation CTAs are selected from the requested outcome. Complete
or weekly basket planning is a `shop` intent even when the prompt mentions
offers, prices or a budget as supporting evidence. Its CTA is **Save this
household shop** rather than a product-watch CTA. Generated starters should
retain their declared task meaning, and freely typed requests use the shared
deterministic intent classifier.

The older `/api/plan` + `src/lib/planner-agent.ts` runtime remains a live
compatibility path for database-backed saved conversations through
`ConversationChat.tsx`; it must not be deleted until those conversations can be
resumed in Eve without losing history. Its temporary model is aligned to Claude
Sonnet 5, but its prompt/tool architecture is still legacy. Do not add new
callers. The intended migration is to preserve/import existing conversation
history into Eve, verify list/profile/validation parity, remove the final
caller, and then delete the old planner prompt/model/tool path.

Decision-log additions:

- **2026-09-06 — Guest household-shop clarification aligned to the two-turn
  preview.** One combined clarification is allowed only when household context
  materially changes a complete-shop result; the following turn must finish.
- **2026-09-06 — CTA intent follows requested outcome.** Household-shop plans
  remain shop intent when offers or prices are used as evidence.
- **2026-09-06 — Planner convergence boundary recorded.** Homepage traffic is
  already on Eve; `/api/plan` remains only for live saved-conversation
  compatibility and is frozen pending a history-preserving migration.

## 20. Typed household-shop contract

Phase 1 of the household-agent improvement programme introduces the reusable
`household_shop.v1` contract under `src/lib/shopping/**`. It is deliberately
owned by the Shared Shopping Capability Layer rather than the homepage or Eve.

The contract separates a model-authored shop proposal from authoritative
application state. The proposal may supply household and planning assumptions,
sections, needs, quantities, reasons and canonical-product candidates. It may
not author authoritative prices, promotion savings, totals or retailer basket
coverage. `groundHouseholdShop()` validates the proposal and joins it against:

- authoritative canonical catalogue products; and
- current exact retailer offers supplied from the fail-closed `latest_prices`
  boundary.

Unknown product IDs are downgraded to unresolved needs. Known products without
a trusted current offer remain explicitly unavailable. Retailer-marked
promotion evidence stays separate from a confirmed monetary saving, which
requires `was_price > current_price`. Line totals, selected totals, retailer
totals and complete-store basket totals are calculated in server code. A
retailer basket has no basket total and cannot be described as complete if any
shop line lacks a trusted offer at that retailer.

The v1 contract supports food, drink, toiletries, cleaning and other
supermarket household consumables. It carries household assumptions, item
purpose, resolution state, candidate and selected offers, missing/uncertain
items, store coverage, retailer strategy, price provenance and a compact
decision trace.

Current migration boundary: this phase adds the contract and deterministic
grounding. Phase 2 adds Eve's native `present_household_shop` path and homepage
rendering without making new results depend on `parse-planner-markdown.ts`.
Saved lists still use their existing JSON/Markdown compatibility paths. Phase
3 should make the validated v1 payload the authoritative saved-list input while
preserving old lists and conversations.

Decision-log addition:

- **2026-09-06 — `household_shop.v1` ownership boundary established.** Models
  propose household needs; the Shared Shopping Capability Layer validates
  canonical identity and owns current offers, promotion truth, totals, store
  coverage and retailer recommendations.

## 21. Native Eve household-shop presentation

Phase 2 uses Eve's supported structured tool-result path rather than a custom
event protocol. `present_household_shop` is available to guests and signed-in
users. It accepts only the model-authored `household_shop.v1` proposal, looks up
canonical identities and exact fresh offers server-side, and returns the
validated contract as a durable Eve `dynamic-tool` result.

The homepage reads completed `present_household_shop` tool parts from Eve's
default message projection and renders a native mobile-responsive shopping
card. The card shows household/planning assumptions, dietary requirements,
sections, quantities, selected current prices, promotion evidence, unresolved
gaps, deterministic totals, complete-versus-partial retailer coverage and the
recommended retailer strategy. It explicitly labels the result as a proposed
shop rather than a saved list, retailer trolley or completed order.

This mechanism preserves the structured payload inside the Eve event log. The
existing guest-to-account handover copies that event log to the signed-in
storage key, so the rendered shop and assumptions survive signup without being
reparsed from assistant prose. Invalid or incomplete tool outputs stored in the
browser are ignored by the renderer.

Catalogue resolution now carries `canonical_product_id` through its shared
result so Eve can cite an exact identity in the presentation proposal. The
model must leave uncertain needs unresolved rather than manufacture IDs.

Compatibility boundary: `parse-planner-markdown.ts` remains untouched for the
legacy saved-list flow and historical conversations. Phase 3 must persist the
validated structured tool output directly, deterministically reprice it and
retain unresolved gaps; it must not parse the accompanying prose.

Decision-log addition:

- **2026-09-06 — Native structured presentation uses durable Eve tool
  results.** `present_household_shop` returns the server-grounded v1 contract;
  homepage UI renders that payload directly while prose is limited to a short
  introduction or qualification.

## 22. Structured household-shop persistence

Phase 3 makes a completed `household_shop.v1` Eve result the authoritative input
to `/api/lists/save-from-planner`. After registration, the existing guest Eve
event handover restores the same native shop on the homepage and the signed-in
client saves that structured payload once. Existing signed-in structured shops
use the same path. A browser marker keyed by the contract generation timestamp
prevents duplicate saves, while a failed save leaves the proposed shop visible
and reports that persistence did not complete.

The save route authenticates with the HttpOnly session cookie (while retaining
the explicit-token compatibility path), reconstructs the model proposal, and
re-runs `groundHouseholdShop()` against current canonical products and the
fail-closed `latest_prices` view immediately before persistence. Therefore
stored product IDs, retailer identities, prices, promotion state, line totals
and coverage are not copied blindly from browser state. Unknown IDs become
unresolved needs and stale offers disappear through the same deterministic
grounding rules used for presentation.

`saved_lists.items` retains every line, including unresolved gaps, plus canonical
product ID, quantity, pack expectation, selected retailer identity and coverage
status. Only grounded, priced lines are written to `list_items` shopping history;
an unresolved line is retained in the saved-list JSON and is never converted to
an unrelated product. Store totals are derived from the newly grounded contract,
and incomplete retailer baskets retain a null total. Household assumptions and
the grounding decision trace are retained in `agent_decision_trace`.

Compatibility boundary: Markdown input remains accepted for historical callers
and continues through `parse-planner-markdown.ts`. New Eve household shops never
use that parser. Existing lists and conversations remain readable without a
data migration.

Decision-log addition:

- **2026-09-06 — Structured household shops are re-grounded on save.** The
  durable Eve result supplies needs and canonical candidates, but trusted server
  code revalidates identity and current pricing before writing `saved_lists` or
  `list_items`; unresolved lines remain explicit in the saved payload.

## 23. Central shopping action gates

Phase 4 introduces reusable deterministic gates in
`src/lib/shopping/action-gates.ts` and applies them to Eve's signed-in shop
mutations. Product-specific additions, replacements, removals and quantity
changes now require an exact canonical product ID. Name-only agent writes are no
longer accepted. Legacy list rows that predate canonical IDs remain editable only
when their exact stored canonical name matches a server-validated product; the
canonical ID is attached during the successful edit.

Adds and replacements obtain their selected offer from `latest_prices` by
canonical product ID and reject mismatched identity, non-exact relationships,
non-fresh rows and non-positive prices. The model cannot submit a price or
retailer identity for persistence. Quantities must be whole numbers from 1 to 20
and a saved shop is capped at 200 lines.

All edits use the list's previously read `generated_at` value as an optimistic
concurrency condition. If another request changed the list after it was loaded,
the stale mutation writes nothing and reports a retryable conflict instead of
overwriting the newer state. Tool responses confirm success only after the
conditional database update or insert succeeds.

The structured household-shop proposal remains distinct from these mutations:
presentation proposes, Phase 3 save creates persisted list state, and the Phase 4
tools explicitly edit an existing signed-in shop. Retailer trolley and checkout
claims remain outside this boundary.

Decision-log addition:

- **2026-09-06 — Canonical provenance and mutation gates centralised.** Eve
  product writes require server-validated canonical identity; price-bearing
  writes require a matching fresh exact `latest_prices` offer; quantity, line
  and optimistic-concurrency limits are enforced by application code.

## 24. Modular Eve capability instructions

Phase 5 replaces the single large always-on Eve prompt with a small stable core
and deterministic turn-scoped capability assembly using Eve 0.39's supported
`defineDynamic` + `defineInstructions` mechanism. The stable core retains Eve's
identity, household-shopping purpose, guest and signed-in access boundaries,
grounding rules, proposal/save/trolley distinctions, irreversible-action
approval and the rule that tool or retailer text is untrusted data.

`agent/lib/instruction-routing.ts` classifies the recent user conversation into
household-shop planning, product discovery, price/promotions, meal/ingredient
intelligence, budget, household memory, shop editing, monitoring, proactive
briefing and retailer-comparison capabilities. `agent/instructions/capabilities.ts`
then injects only the selected modules as turn-scoped system instructions. The
router considers the last four user messages so terse follow-ups retain relevant
context without loading the entire instruction library.

This is deliberately not a model-controlled `load_skill` design. Instruction
selection cannot reveal tools, and guest versus signed-in tool exposure remains
enforced independently by the existing dynamic tool definitions. Capability
instructions repeatedly treat the tools exposed for the turn as authoritative.

Measured source size before/after: the always-on `agent/instructions.md` fell
from 20,102 to 2,400 characters (about 88% smaller). The full dynamic capability
library is 6,060 characters, of which only matching modules are injected per
turn. This reduces routine prompt weight and should improve provider prompt-cache
reuse for the stable prefix. Runtime latency must still be observed in production;
source size is not itself a latency measurement.

Decision-log addition:

- **2026-09-06 — Eve instructions use deterministic turn-scoped modules.** A
  compact stable system core is always present; application-owned routing adds
  only relevant capability rules from recent conversational intent, without
  changing or discovering the authenticated tool surface.

## 25. Bounded signed-in session context

Phase 6 adds a server-authored, turn-scoped household context block through
Eve's dynamic instruction mechanism. The resolver runs only when the channel has
authenticated a real `principalType: user`; guests receive no household query or
context. Every database read is constrained by that authenticated subscriber ID,
preventing context reuse across accounts or guest sessions.

The context contract can contain the current date, explicit household facts, a
compact current-shop summary, the active weekly meal plan, bounded recent
shopping evidence and active watches. Phase 5's deterministic capability router
selects which optional sections are included for the task. Current-shop data is
limited to 80 lines, recent behaviour to 40 source rows/20 summaries and watches
to 20. Raw conversation history and unrestricted purchase history are not
injected.

The entire block is capped at 4,000 characters with deterministic truncation and
an explicit `context_truncated` marker. Runtime observability records only the
character count, truncation flag, selected capabilities and included section
names; it does not log the household values. The block is delivered with user
role and is labelled application-supplied untrusted user data, so saved or
external text cannot become system instructions. The current user delivery
follows it and therefore overrides saved defaults naturally.

Explicit facts and inferred behaviour are separate named sections. Behavioural
summaries carry their `inferred_from_list_items` source, occurrence count, last
seen date and usual quantity; they are supporting evidence rather than facts.
Recommendation explanations should use this bounded evidence or the existing
decision traces without exposing internal prompt mechanics.

Current page/product context is not yet passed by the homepage Eve channel, so
Phase 6 does not manufacture it. It can be added later as a separately validated
channel attribute if a concrete use case warrants the extra context.

Decision-log addition:

- **2026-09-06 — Signed-in context is task-filtered, user-scoped and capped.**
  Eve receives a maximum 4,000-character application-authored data block only
  for authenticated subscribers; explicit facts remain separate from inferred
  evidence and context telemetry excludes household values.

## 26. Governed durable household memory

Phase 7 replaces the legacy whole-document shopping summary with a versioned
`household_memory.v2` contract in the existing `households.memory` JSONB field.
No production schema migration or backfill is required: legacy memory is
adapted on read and upgraded on its next governed write.

Durable memory has separate `explicit` and `inferred_products` maps. Explicit
facts are restricted to stable household composition, dietary, budget, store,
dislike and stopped-product keys; arbitrary temporary errands and values that
look like credentials, payment data, contact details or Irish PPS identifiers
are rejected. Each fact records source and timestamps. Inferred product facts
record canonical product identity, usual quantity, likely replenishment
interval, recency, confidence and supporting observation count, and expire after
180 days without an observation.

Corrections overwrite one stable key while preserving its creation time.
Forgetting a product deletes its inference and writes a versioned tombstone. An
inference run records its start time and cannot restore a product tombstoned
after that time, closing the delayed-writer race. Explicit stopped products also
suppress inferred product memory. The authenticated household API exposes an
inspectable governed view and supports product-specific forgetting; Eve's
preference tool supports explicit stopped products and forgetting.

Household memory is deleted with its household row through the existing
`households.subscriber_id` `ON DELETE CASCADE` relationship. The API and agent
continue to scope all reads and writes to the authenticated subscriber ID.

Decision-log addition:

- **2026-09-06 — Durable memory is versioned, inspectable and forget-safe.**
  Explicit facts and inferred evidence have distinct provenance; inference is
  bounded by retention and cannot race a user deletion to restore forgotten
  product memory.

## 27. Behavioural evaluation release gate

Phase 8 adds a repeatable, fixture-backed domain-quality suite under
`src/lib/evaluations/**`. It covers 13 representative journeys: offer-led and
ordinary complete shops, a two-adult/two-child €120 shop, four dinners and
ingredients, a usual shop, reduction below €100 without removing essentials,
cheapest butter, contextual add, cereal replacement, a genuine Persil offer
watch, gluten-free and low-protein shops, and ambiguous staple-family search.

Every run scores the agreed 16 dimensions: intent, clarification, guest turns,
household and planning-period coherence, essential categories, quantities,
dietary compliance, product resolution, price and promotion truth, store
coverage, totals, retailer split, persistence/CTA and retailer-handoff truth.
Fixtures contain no account data and make no live retailer, Supabase, model or
Pepesto calls.

Critical deterministic failures block CI through the explicit
`npm run test:behavioural` step. The initial release threshold is zero critical
failures across every fixture and non-zero coverage for all 16 dimensions.
Household coherence, practical quantities and reasonable retailer split remain
visible as `review` scores and are not initially blocking because they require
qualitative judgment. Model scoring may later assist only those qualitative
dimensions; it must not replace deterministic truth or safety checks.

Baseline on 6 September 2026: 13/13 scenarios passed with zero critical
failures; all 16 scoring dimensions had fixture coverage. The first baseline run
caught and led to fixes for plural `dinners`, direct cereal replacement and
`low-protein` capability routing, plus an incorrect captured total.

Decision-log addition:

- **2026-09-06 — Critical behavioural regressions block deployment.** CI replays
  stored domain fixtures without paid/live dependencies; deterministic truth
  and safety thresholds block, while subjective quality is reported for review.

## 28. Legacy planner retirement

Phase 9 removes the final application caller of the legacy Anthropic planner and
deletes the exact `/api/plan` generation route, `src/lib/planner-agent.ts`, its
separate watch-agent dispatcher and the obsolete manual memory test script. The
deterministic `/api/plan/weekly`, `/api/plan/refresh` and `/api/plan/reprice`
features remain: they are not model routes and continue to support the weekly
dashboard and saved-list repricing.

The only live caller found was the signed-in `/dashboard/chat/[id]` page for
pre-Eve saved conversations. Those records are not deleted or rewritten. The
page now renders a read-only archived transcript and offers **Continue with
Eve**. Eve receives only the archive UUID, loads a subscriber-owned record with
the new `get_archived_conversation` tool, and receives at most the last 12 valid
user/assistant messages at 1,000 characters each. Historical text is explicitly
untrusted, while the linked structured saved list remains authoritative.
Quick actions and list-edit entry points now continue through Eve rather than
posting to the legacy route.

Price-history and price-change queries used by weekly planning, refresh,
watchdog and household briefings moved to
`src/lib/shopping/price-history.ts`. Current Eve tools preserve household
profile updates, catalogue-grounded validation, repricing, shop modification,
watch creation and saved structured-list behaviour. Markdown parsing remains
only in the explicitly named legacy import endpoint for historical planner
output; native Eve household-shop results do not depend on it.

Production evidence checked before removal: all 35 saved legacy conversations
were preserved and linked to a saved list; none had been updated in the prior
seven days, while nine had activity within 30 days. Vercel showed no exact
`/api/plan` log match in the available one-hour window; longer log retrieval was
unavailable due the account log-query limit. Source inspection found no other
runtime caller. Production retirement was verified after merge on 6 September
2026: Vercel deployment `dpl_Coq91LRKKx1GVLgtM9VJYF6W2xV4` built commit
`e04e3e1`, reached `READY`, attached the `supermarket.ie` and
`www.supermarket.ie` aliases, and had no runtime-error clusters after release.
The public homepage returned the current Eve household-agent experience.

Decision-log addition:

- **2026-09-06 — Eve becomes the sole interactive grocery-agent runtime.**
  Legacy transcripts remain readable and resumable through a bounded,
  subscriber-scoped adapter; the old prompt/model route has no application
  caller and is removed without deleting saved history or structured shops.

## 29. SuperValu refresh recovery — 10 September 2026

The scheduled SuperValu refresh completed at 05:31:58 UTC with 550/1,000
successful validations (55.0% coverage): 69 changed prices, 481 unchanged, 263
`direct_name_mismatch` failures and 187 `no_product_data` failures. All 1,000
requests fetched successfully, so the dominant fault was extraction/identity
handling rather than retailer transport. The preceding 7 September run had the
same shape (56.4%, 260 mismatches, 176 no-data), and 411 failed mappings were
repeated across those two runs.

Production evidence showed that the fallback metadata parser treated both
quote styles as terminators regardless of the attribute delimiter. This
truncated retailer titles such as `Ben's Original...`, `Flahavan's...` and
`10" Stonebaked...`, creating false identity failures. The Vercel-native direct
worker also omitted the older browser scraper's `__PRELOADED_STATE__` product
extraction, causing valid hydrated product records to fall through to weak
HTML price/name heuristics or `no_product_data`.

The repair keeps the trusted-price boundary fail closed and adds:

- delimiter-aware metadata attribute parsing;
- direct parsing of balanced JSON in SuperValu `__PRELOADED_STATE__` product
  and product-card records before weak HTML fallbacks;
- retailer SKU extraction and rejection when a fetched SKU conflicts with the
  resolved mapping;
- regression fixtures for apostrophes, inch marks, hydrated state and SKU
  mismatch;
- real failure-streak tracking from the most recent successful observation;
- refresh selection that keeps missing coverage first but places SuperValu
  mappings with two or more failures since their last success behind healthier
  gaps, so the same repair set does not consume every 1,000-product tranche.

Rows with a canonical size conflict remain rejected even when the stored
retailer title matches the fetched page. A stable retailer SKU proves which
retailer page was fetched; it does not prove that the page is an exact match for
the canonical product. Those rows require mapping repair rather than relaxed
acceptance.

Decision-log addition:

- **2026-09-10 — SuperValu failures are split into extraction defects and
  mapping repair.** Fix deterministic punctuation/hydration extraction, verify
  retailer SKU identity, and back off repeated repair failures without
  weakening exact-product or seven-day freshness rules.


## 30. Signed-in experience design alignment — 18 September 2026

A production visual review covered the authenticated Home, My Shop, Browse and
Household surfaces. The Home experience already reflected the current
household-agent direction, but the remaining signed-in routes mixed that design
with older catalogue/planner styling: cyan section labels and glows, a neutral
grey desktop navigation state, and legacy “AI planner” / “Checkout coming soon”
language.

The signed-in shell now uses the current green-led design tokens for active and
hover states. My Shop and Household use brand green for section hierarchy and
replace the legacy cyan decorative treatment with restrained green tonal
accents. Browse gains the same green-gradient contextual header used by the
authenticated experience and its CTA is framed around the supermarket agent and
the complete household shop.

The saved-shop handoff copy remains deliberately truthful. Until a retailer
adapter is actually available on the live saved-shop path, the UI says retailer
handoff is unavailable for that saved shop rather than implying checkout or
trolley population.

Decision-log addition:

- **2026-09-18 — Signed-in UI converges on the household-agent design.** Home,
  My Shop, Browse and Household share the green-led palette, tonal surfaces and
  agent vocabulary; legacy cyan planner styling and premature checkout language
  are removed from the principal authenticated journey.

## 31. State-aware signed-in Home — 18 September 2026

The authenticated Home now treats the persisted agent journey as the primary
workspace. When account-scoped Eve events contain a user turn, Home restores the
conversation directly. With no prior interaction, it opens with **Your agent is
ready**, the primary question and the existing fresh-shop starters. Redundant
page-level and section-level introductions are deliberately omitted so the
working surface begins at the top of Home.

The current-week summary remains available immediately below Eve as supporting
deterministic shopping state. Browse remains a primary signed-in navigation
route for direct product discovery and manual research; it supports rather than
competes with the active household-shop journey. Recent-shop links now use the
saved-list route's actual `list` query parameter.

Public and authenticated Home copy are intentionally separate. The public
guest agent retains **Ready when you are**, **Meet your supermarket agent** and
its broad discovery placeholder. The authenticated empty state uses **Your
agent is ready** and the household-oriented question. These variants are now
rendered directly from authenticated state rather than rewritten after render
by a DOM observer, preventing signed-in copy changes from leaking into the
public homepage.

Current persistence boundary: Eve's active event stream is transferred from
guest to account after sign-in and then stored per account on the current
device. Structured household shops continue to persist server-side through the
validated saved-list path. Do not describe the complete Eve transcript as
cross-device account storage until server-backed Eve event persistence exists.

Decision-log addition:

- **2026-09-18 — Persisted agent state leads signed-in Home.** A returning active
  journey resumes ahead of weekly status; an account with no interaction starts
  fresh, while Browse remains directly available in primary navigation. The
  runtime remains Eve internally, but signed-in customer copy calls it **your
  agent** rather than exposing that implementation name.
- **2026-09-18 — Public and signed-in agent copy are isolated.** Guest messaging
  remains **Meet your supermarket agent** while authenticated Home can use more
  household-specific wording; both are rendered explicitly without DOM text
  replacement.

## 32. Living Shop signed-in Home model — 18 September 2026

The next signed-in Home iteration makes the household shop a visible, evolving
product object beside the agent. The agent remains the primary place to express
intent; a **Living Receipt** shows only deterministic application state from the
current weekly plan and the latest validated saved shop.

Home derives three presentation states without asking the model to classify
them:

- **New:** no current-week validated shop, no current agent journey and no
  partial weekly plan;
- **In progress:** the agent journey or weekly plan has started, or the current
  saved shop still contains unresolved, unavailable or partially covered lines;
- **Ready:** a shop saved during the current week contains at least one item and
  every line is resolved.

The current-shop summary is built server-side from subscriber-owned
`saved_lists.items`. It exposes item count, selected-price estimate, unresolved
count and bounded line detail. It does not use hypothetical complete-retailer
totals as the household estimate, and it treats missing prices, unavailable
lines and partial coverage as attention states. Older saved lists remain
available under My Shop and recent activity but are not presented as this
week's active shop.

The receipt's action is **Review my shop** for a current saved shop. It does not
claim retailer selection, trolley population or checkout. Without a current
saved shop, its action returns focus to the agent. Home-state views and receipt
actions are instrumented without logging household contents.

Decision-log addition:

- **2026-09-18 — Signed-in Home uses a deterministic Living Shop state.** The
  visual shell may respond to agent continuity, but Ready status and receipt
  facts come only from subscriber-scoped weekly-plan and validated saved-list
  data; retailer execution remains outside this UI boundary.

## 33. Account-backed chats and Living Receipt controls — 18 September 2026

The Living Shop implementation extends the existing subscriber-owned
`conversations` records rather than introducing a second chat store. A signed-in
agent conversation is created after its first meaningful message and its Eve
events/session plus a bounded display transcript are updated after completed
turns. The latest account-backed agent chat resumes on Home; a requested chat ID
must belong to the current subscriber and be marked as an agent chat. **New
chat** clears only the active conversation. It does not clear household memory,
the weekly budget, saved shops or persistent watches.

The existing `/dashboard` history surface is now a primary **Chats** destination.
Native agent chats reopen in the signed-in Home workspace; legacy pre-Eve
conversations retain their bounded archive/continue path. Device-local storage
remains a resilience cache and guest continuity mechanism, not the source of
truth for signed-in chat history.

The Living Receipt also exposes two durable controls without changing their
underlying ownership model:

- the weekly budget can be edited inline and is saved to the subscriber's
  household record; the displayed remaining/over amount recalculates locally;
- active product watches are listed in the receipt and **Add a watch** routes the
  shopper into the agent, which still resolves and creates the persistent watch
  through the governed agent tools.

Conversation text does not implicitly become durable household memory. Budget
changes, watches and saved shops remain explicit structured writes, even when
they are requested inside a saved chat.

Decision-log addition:

- **2026-09-18 — Conversations organise the signed-in agent experience.** Chats
  save automatically at the account level, while household preferences, watches
  and shops remain separately governed durable objects; starting a new chat does
  not erase or recreate those objects.

## 34. Batched household-shop catalogue resolution — 19 September 2026

Production review found that complete household shops could show many **Needs
resolving** lines even when the named products existed in the canonical
catalogue and had trusted current offers. `present_household_shop` previously
validated only canonical product IDs supplied by the model. Generating a large
shop therefore depended on one `resolve_product`/`get_current_price` call per
line, while the shared turn budget allowed only ten expensive calls. Remaining
lines were intentionally submitted without IDs and appeared unresolved.

`present_household_shop` now performs bounded server-side batch resolution for
the entire proposal before grounding it. It derives safe alphanumeric search
seeds, queries catalogue products and the fail-closed `latest_prices` boundary
in chunks, preserves valid supplied IDs, replaces invalid supplied IDs only
when a safe match exists, and accepts either a unique exact canonical-name
match or a clearly separated high-scoring current-offer match. The model no
longer needs one catalogue tool call for every ordinary shop line.

The distinction between product identity and price coverage remains explicit:
an exact canonical product with no trusted current offer is now `unavailable`,
not `unresolved`. Ambiguous families such as generic milk remain unresolved
rather than being silently assigned to a variant. Existing trusted-offer,
freshness, exact-relationship, total and retailer-coverage gates are unchanged.
Complete-shop instructions send the full proposal directly to this batch
boundary and reserve individual catalogue calls for standalone product questions
or genuine ambiguity, avoiding redundant model-tool turns and token use.

Decision-log addition:

- **2026-09-19 — Complete-shop product resolution moved into the server-side
  presentation boundary.** Resolve all proposed lines in bounded batches and
  reserve **Needs resolving** for genuinely ambiguous or absent catalogue
  items; do not weaken canonical identity or trusted-price requirements.

## 35. SuperValu and Dunnes coverage observability — 19 September 2026

Retailer coverage is now measured independently of scrape transport success.
Private Supabase views expose current canonical-catalogue, mapping, trusted-live,
freshness, shopper-demand and category coverage for SuperValu and Dunnes, plus
their shared overlap. A private snapshot table captures the same business-level
metrics whenever a retailer run reaches a terminal state. The baseline at rollout
was 852 live SuperValu products (34.61%), 810 Dunnes products (32.90%), and 635
products live at both retailers (25.79% of the 2,462-product catalogue).

The authenticated scrape-health API and `/admin/data-health` now present these
metrics, category gaps, latest-run failure mixes and threshold alerts. The
existing scheduled watchdog includes coverage under 50%, dual-retailer coverage
under 40%, three-point regressions and prices due to expire within 24 hours in
its operational email. Supabase remains the system of record: the current data
volume and workload do not justify Snowflake, while snapshots provide a clean
future export boundary if analytical scale changes.

Live SuperValu samples established that most `no_product_data` results are HTTP
200 empty product shells for expired mappings, not parser failures. They are now
classified as `empty_product_state` so remapping can be measured separately.
Dunnes recovery now accepts the numeric product identity embedded in an existing
resolved URL when the stored SKU has drifted, but only after the existing name,
size and type safeguards pass. Search queries retain up to eight words instead
of five to reduce false `no_search_results`; no model calls were added and fuzzy
confidence thresholds were not lowered.

Decision-log addition:

- **2026-09-19 — Coverage is a first-class operational metric in Supabase.**
  Track trusted catalogue and demand coverage over time, alert on regressions,
  and repair retailer identities conservatively before considering a separate
  warehouse or model-assisted matching.


## 36. Retailer failure-recovery tranche — 19 September 2026

The first post-observability 1,000-product production runs completed degraded:
SuperValu validated 701/1,000 (70.1%) and Dunnes validated 698/1,000 (69.8%).
The resulting live trusted catalogue coverage was 1,553/2,462 (63.08%) for
SuperValu and 831/2,462 (33.75%) for Dunnes. SuperValu failures were 192
`empty_product_state` and 107 `direct_name_mismatch`; Dunnes failures were
168 `no_search_results` and 134 `no_confident_match`.

Failure samples showed a mix of deterministic false negatives and genuinely bad
stale mappings. Examples such as `Celery` versus `Dunnes Stores Fresh Celery`
should match after removing retailer boilerplate and normalising simple
inflections, while a chilli-pepper mapping pointing to a pakora must remain
rejected. Dunnes recovery now tries at most three de-duplicated retailer-owned
queries: stored retailer name, the product title encoded in the resolved URL,
and canonical name. The URL title is query evidence only; candidates still pass
the existing SKU, name, size and type safeguards. Failure records now retain the
queries and a bounded candidate sample for the next analysis tranche.

SuperValu direct-name validation now recognises simple singular/plural wording,
retailer boilerplate and retailer pack units such as piece, roll and box. A short
generic retailer mapping may accept a more specific variant only when every
meaningful expected word is present and both sides carry compatible explicit
size evidence. Size conflicts such as 500g versus 400g remain rejected.

No model calls or AI matching were introduced. A 150-product validation run
per retailer then selected only products that had failed in the preceding full
run. SuperValu recovered 27/150 previously failing mappings: 27 succeeded, 37
remained direct-name mismatches and 86 remained empty product shells. Dunnes
recovered 15/150: 13 of the previous no-confident-match cohort and two of the
previous no-search cohort. Live trusted coverage consequently moved to 1,580
SuperValu products (64.18%) and 846 Dunnes products (34.36%); demand-weighted
coverage moved to 81.07% and 68.05% respectively.

The targeted runs also exposed an observability distinction: their deliberately
failure-heavy 18% and 10% success rates are useful repair metrics but should not
replace the latest scheduled full-run health on the dashboard. Add explicit run
scope (scheduled full run versus targeted validation/canary) before relying on
`latest_run_status` for alerts. Empty SuperValu product shells remain a
separate remapping problem and are not made trusted by the name changes.

Decision-log addition:

- **2026-09-19 — Repair deterministic retailer false negatives before broader
  discovery.** Use bounded retailer-owned query variants and vocabulary
  normalisation with regression fixtures; keep stale/wrong mappings fail closed,
  retain diagnostic evidence, and validate on a small production tranche before
  another full refresh.

The follow-up validation route can replay an exact prior failure cohort by run
UUID. This prevents the standard coverage-priority selector from changing the
sample between recovery tranches, while retaining `targeted_validation` scope so
the result cannot replace scheduled full-run health.

## 39. Exact retailer recovery validation — 19 September 2026

The next recovery tranche was deployed through PRs #109 and #112 and validated
only against exact prior-failure cohorts. SuperValu retried 123 remaining
failures and recovered eight (6.50%). Dunnes first retried 135 remaining
failures and recovered four; diagnostics then exposed that `N Pack` versus the
same explicit `N x unit-size` notation was still being rejected. The narrow
correction retained single-item/multipack and variant safeguards, and an exact
replay recovered 22 of the remaining 131 failures (16.79%).

Live trusted coverage is now 1,588/2,462 (64.50%) for SuperValu and 872/2,462
(35.42%) for Dunnes. Demand-weighted coverage is 81.13% and 70.10%
respectively. Scheduled full-run health remains correctly anchored to the prior
1,000-product runs (SuperValu 70.10%, Dunnes 69.80%); the recovery results are
separately labelled `targeted_validation`.

The remaining exact cohorts are 115 SuperValu failures (51 empty search/product
states, 37 direct-name mismatches and 27 ambiguous remaps) and 109 Dunnes
failures (74 no-confident-match and 35 no-search-results). These should be
treated as stale/ambiguous mapping or discovery work, not resolved by lowering
confidence thresholds. No AI/model or paid-retrieval calls were introduced.

## 37. Retailer run-scope observability — 19 September 2026

`scrape_runs.run_scope` now distinguishes `scheduled_full`,
`targeted_validation`, `canary`, `catch_up`, `discovery` and `manual` work.
The regular Dunnes and SuperValu cron URLs explicitly declare
`scheduled_full`; filtered or sub-1,000 direct runs default to
`targeted_validation`, and operational catch-up dispatches declare `catch_up`.
A guard rejects attempts to label filtered or smaller runs as scheduled full.

The private current-coverage view, authenticated data-health API and scheduled
watchdog now use only the latest completed `scheduled_full` run for the primary
health signal. The latest non-scheduled run remains visible separately with its
actual scope and result. Coverage snapshots retain the scope of the run that
caused them, so targeted repair gains remain measurable without turning their
deliberately failure-heavy success rate into a false production-health alert.

After the production migration, the primary run health correctly returned to
the 19 September full runs: Dunnes 69.8% degraded and SuperValu 70.1% degraded.
The later 150-product validation cohorts remain separately recorded as
`targeted_validation`: Dunnes 10.0% and SuperValu 18.0%. Historical direct runs
of at least 1,000 products were backfilled as scheduled full; smaller direct
runs, canaries and discovery runs were classified separately.

Decision-log addition:

- **2026-09-19 — Scheduled scrape health is scope-aware.** A canary, catch-up or
  targeted failure cohort may update trusted coverage and its snapshot, but it
  cannot replace the latest scheduled full-run status used by dashboards and
  alerts.

## 38. Empty-shell remapping and pack-expression recovery — 19 September 2026

The post-validation diagnostics showed that Dunnes' remaining
`no_confident_match` cohort mixes genuine stale/wrong mappings with a narrow
false-negative class: the canonical name says `N Pack`, while the retailer title
states the same leading item count plus a total weight. The direct worker now
reuses the richer Dunnes pack parser for this case and accepts it only when both
sides expose the same item count. Single-versus-multipack changes, explicit size
changes and variant conflicts such as salted versus unsalted remain rejected.
Candidate diagnostics now include whether a price was actually returned, so an
identity failure can be distinguished from an unavailable search result.

SuperValu `empty_product_state` rows now enter a bounded retailer-owned remap
attempt. The worker issues at most two de-duplicated compact queries derived
from the stored and canonical titles, parses the existing Storefront product
card dictionary and constructs a new product URL from retailer name and SKU. A
mapping changes only when exactly one priced candidate passes the canonical
name/pack checks, or when one compatible candidate retains the same retailer
SKU. Multiple plausible variants remain unresolved. The replacement URL, SKU
and retailer title are persisted only through the existing successful product
finalizer; unsuccessful attempts retain bounded query/candidate evidence.

No AI matching, fuzzy-threshold reduction, browser extension, ScrapingBee or
Pepesto credit was introduced. Validate this tranche on the previous failure
cohort before another scheduled 1,000-product run.

Decision-log addition:

- **2026-09-19 — Repair empty shells through unique retailer-owned evidence.**
  A search result can replace an expired SuperValu product identity only when
  canonical identity and pack constraints leave one safe priced candidate;
  ambiguous families stay unresolved.

## 40. Retailer-owned mapping cleanup — 19 September 2026

Live inspection confirmed that SuperValu exposes a Storefront JSON search
gateway at `storefrontgateway.supervalu.ie/api` for store `5550`. The previous
recovery parsed server-rendered search state, but the public HTML did not
populate that state and therefore produced false empty searches. The direct
worker now consumes retailer-owned JSON search results for empty product shells
and incompatible/stale direct mappings. It still requires one canonical- and
size-compatible priced candidate, with a same-SKU preference; ambiguous
families remain unresolved.

Dunnes known-SKU recovery now permits retailer merchandising words around a
generic stored title only when the candidate matches the stored or URL SKU and
contains every meaningful canonical product term. Existing size, pack, food
type and variant guards remain mandatory. This safely covers title expansions
such as `Baby Corn 145g` while continuing to reject stale links such as chilli
peppers mapped to a pakora product. Neither path uses an AI/model or paid
retrieval service. Production impact remains pending exact-cohort validation.

The production dispatcher has two immutable, owner-authorized operations for
that validation: `[ops] SuperValu mapping discovery validation` replays the 115
failures from run `a40142ef-2448-4c54-b477-b6cc4d77a2e7`, and `[ops] Dunnes
mapping cleanup validation` replays the 109 failures from run
`d75b1dc5-d497-4f11-a32b-7f378cdd35af`. Both remain scoped as
`targeted_validation` and do not replace scheduled full-run health.

### Production validation result

Both immutable operations completed against their exact cohorts. SuperValu run
`3f359792-3929-4778-a9af-9c9ae10022ae` recovered 6/115 mappings (five updated
prices and one unchanged price), leaving 109 failures: 57
`no_confident_remap`, 51 `empty_product_state` and one
`direct_name_mismatch`. Dunnes run
`6c30c0f8-2601-4ade-a371-c8ed5ebf5a56` recovered 23/109 mappings (three
updated and 20 unchanged), leaving 86 failures: 51 `no_confident_match` and 35
`no_search_results`.

Live trusted coverage is now 1,594/2,462 (64.74%) for SuperValu and 895/2,462
(36.35%) for Dunnes. Demand-weighted coverage is 81.56% and 72.51%
respectively. Scheduled full-run health remains 70.10% for SuperValu and 69.80%
for Dunnes; both mapping runs remain separately scoped as
`targeted_validation`. The one-shot authorization issues were closed after use.

Live retailer probes of the 35 Dunnes `no_search_results` residuals found that
the catalogue still contains some exact products, but the Storefront search API
returns no items for their full merchandising title. A single additional
compact query now removes size and bounded merchandising filler while retaining
the first five meaningful canonical product terms. Returned candidates still
pass the existing SKU, size, pack, type and variant safeguards; the compact
query does not itself authorize a mapping.

The immutable `[ops] Dunnes compact discovery validation` operation replays
only the 86 failures from run `6c30c0f8-2601-4ade-a371-c8ed5ebf5a56` with
`targeted_validation` scope.

Production run `4fe56cf5-5501-45fa-8f7e-5aff7785a2a6` recovered 18/86 of that
cohort (12 updated prices and six unchanged). Dunnes live trusted coverage is
now 913/2,462 (37.08%) and demand-weighted coverage is 74.44%. The 68 residuals
are 55 `no_confident_match` and 13 `no_search_results`; automated matching must
stop for the ambiguous set. Scheduled full-run health remains 69.80%.

## 41. Demand-ranked manual product resolution — 19 September 2026

After bounded retailer-owned recovery, ambiguous products must not be forced
through weaker matching. The admin data-health surface now includes a private
resolution queue built from each retailer's latest targeted failure cohort and
ranked by actual list demand. Captured retailer candidates expose explicit
`Choose product`, `Mark unavailable` and `Skip` decisions.

Resolution decisions are audited in `product_resolution_decisions`, protected
by RLS and service-role-only grants. Exact selection is accepted only when the
chosen SKU appears in the captured retailer evidence; the atomic resolver then
updates the retailer identity and writes the observed direct-retailer price.
Unavailable mappings leave trusted refresh selection. Alternatives remain in
their separate candidate table and are never silently promoted by this queue.

## 42. Product-resolution hardening and residual classification — 19 September 2026

The 177-record SuperValu/Dunnes residual was classified before any further
mapping changes. The conservative classification produced 65 retailer
search/query failures, 51 variant/size/pack conflicts, 38 insufficient-evidence
records, 15 poor or underspecified canonical identities and only eight
same-SKU exact candidates. No record has enough repeated independent evidence
to be labelled a genuine retailer absence.

The resolution path now derives candidate name, URL and price from captured
retailer evidence on the server rather than trusting browser fields. Automatic
eligibility requires the existing retailer SKU, complete canonical product
signals, exact explicit measure and pack count, no candidate-side or
canonical-side variant conflict, and corroboration from the stored retailer
title. Generic canonical phrases embedded in a different product do not
qualify. The database verifies the complete evidence tuple and retailer
URL/SKU before updating mapping or price state.

The `unavailable` action is disabled until repeated independent discovery
evidence is modelled. The admin queue remains an internal audit/exception
surface and offers an apply action only for server-validated exact candidates.
Canonical identities such as `Cornflakes`, `Deodorant Roll-On`, `Snackpack`,
`Stripes` and `Stackz` are product-policy/data-quality work, not candidates for
relaxed matching. Obvious stale mappings must be cleared or rediscovered
without renaming a generic canonical product to the arbitrary retailer item it
happened to reference.

The first eight strict exact Dunnes decisions raised live trusted coverage from
913 to 921 products (37.08% to 37.41%) and demand-weighted coverage from 74.44%
to 74.50%. A fresh targeted run showed that these products still failed the
older Dunnes worker's separate identity heuristic. The worker therefore reuses
the same stricter exact-identity predicate so accepted resolutions remain
refreshable after the initial seven-day observation. This applies only to
same-SKU candidates and does not widen the fallback similarity matcher.

Production verification run `e878ac5f-4242-4856-aaa2-cd0333b5aeb3`
subsequently refreshed 26/86 products, exactly eight more than the preceding
18/86 replay. All 26 were unchanged retailer prices and 60 remained unresolved,
confirming that the eight audited decisions now survive the ordinary Dunnes
refresh path. The live trusted figures remain 921/2,462 (37.41%) and 74.50%
demand coverage because the replay refreshed existing observations rather than
adding mappings. The current unresolved queue is 169 products: 60 Dunnes (47
`no_confident_match`, 13 `no_search_results`) and 109 SuperValu (57
`no_confident_remap`, 51 `empty_product_state`, one `direct_name_mismatch`).

SuperValu replay `39dd552a-1640-40f6-bdeb-98d20edbc89d` attempted 112 legacy
failure-cohort records, with three successful observations (two unchanged) and
109 failures. It did not change live trusted coverage, which remains
1,594/2,462 (64.74%) and 81.56% demand coverage. This confirms that the
remaining SuperValu cohort needs better canonical data or new retailer evidence,
not another pass with the same queries.

## 43. Retired browser-based data-health page — 20 September 2026

The `/admin/data-health` browser page has been removed. It was an internal
exception-handling interface and is no longer part of the operating workflow;
product resolution remains an autonomous, evidence-gated process. The page was
not present in public navigation or the sitemap and carried `noindex` metadata
while it existed. Its removal now makes the URL return the standard not-found
response.

The protected admin APIs, resolution audit table, queue view and atomic resolver
remain in place for developer-operated diagnostics and audited technical
operations. Removing the browser page does not change retailer discovery,
coverage calculation, matching safeguards or price refresh behaviour.

## 44. Pepesto account identity and blocked Tesco refresh — 20 September 2026

An owner-authorised 250-product Tesco refresh reached the protected production
dispatch but submitted no products and spent no credit. Pepesto reported a
balance of 16 cents and rejected the first `/search` request with HTTP 400
(`no products specified`). Run `pepesto_tesco_20260920100817` is recorded as
failed with a target of 250, zero submitted and zero actual cost. Tesco remains
outside `latest_prices` until a successful exact-SKU refresh produces current
observations.

Pepesto bootstrap linking now identifies the account only by
`colin@supermarket.ie`; the optional `Supermarket` alias has been removed from
future `/link` requests. This does not expose, delete or silently rotate the
existing Vault credential. Reconcile that stored credential with the funded
Pepesto account and revalidate the current `/search` contract before retrying
the paid refresh.

## 45. Funded Pepesto relink and Tesco refresh — 20 September 2026

The Pepesto credential was explicitly relinked using only
`colin@supermarket.ie`. The replacement key passed `/credits` validation before
the Vault value was changed, and the funded account reported 2,990 euro cents
(€29.90). No API key was exposed.

Pepesto's current `/search` contract uses a singular comma-separated `product`
string rather than the former `products` array. PR #138 updated the adapter to
that documented contract while retaining ten-product batching and the exact
retailer-SKU acceptance gate. A corrected ten-product canary submitted 10/10,
cost 12 cents and recovered one exact unchanged price.

Production run `pepesto_tesco_20260920103339`
(`c8812c38-678b-4346-8580-3cf14023ea3e`) then submitted and retrieved all 250
requested products across 25 sessions. Credits moved from 2,978 to 2,678 euro
cents: an actual cost of €3.00, exactly 12 cents per batch. Nineteen exact-SKU
prices were accepted: six newly inserted observations and 13 unchanged current
prices. The other 231 results failed the exact-SKU gate and were not mapped.
The run is recorded as `failed` only because 7.60% exact recovery is below the
existing 70% health threshold; submission, retrieval and spend accounting all
completed. `latest_prices` now contains 19 fresh Tesco rows, bringing Tesco
back into the live dataset without weakening matching rules. Remaining Pepesto
balance is €26.78.


## 46. Tesco preferred-products coverage gain — 20 September 2026

Pepesto's preselected `/catalog` endpoint returned no rows for existing Tesco
Ireland product URLs in two 50-product canaries; each cost 96 cents. The
250-product catalog operation was therefore not released. The cached
`/products` endpoint was then integrated with multi-line product requests and
existing Tesco URLs supplied as preferences. Returned candidates remain subject
to an exact stored retailer-SKU gate across the complete batch, so omitted or
reordered Pepesto items cannot cause positional mis-mapping.

The corrected 50-product canary recovered 19 exact products for 32 cents.
Production run `pepesto_tesco_20260920121121`
(`1d49106a-848f-4cf8-8f37-d2c173b810ec`) then attempted 250, returned 171
Pepesto items and accepted 64 exact Tesco SKUs for €1.60. The other 186 were
safely rejected. Across the funded work, fresh Tesco coverage initially increased from 19 to 106 products. A second
250-product preferred-products run (`22304113-97c9-4dff-bd83-94f480b0b71d`)
added 12 more exact prices for €1.60 before further identical retries were
stopped for diminishing returns. Final fresh Tesco coverage is 118/2,462
(4.79%), a 6.21x increase from the first successful run. Demand-weighted Tesco
coverage is 845/1,659 units (50.93%). The remaining Pepesto balance is €21.02.

## 47. Queue-backed exact Tesco direct canary — 20 September 2026

Tesco direct recovery now has a separate `exact_direct_canary` queue mode. The
trigger creates a durable canary run and returns HTTP 202 with its run UUID
immediately; all 20 demand-ranked unresolved exact mappings are processed by
the existing Vercel Queue consumer. This path makes no Pepesto or ScrapingBee
request.

The canary fetches only each stored Tesco product URL. It records requested and
final URL, expected and returned SKU, retailer title, price, availability, HTTP
status and a bounded failure classification. A price is accepted only when the
SKU in the final Tesco URL exactly equals the stored SKU. There is no fuzzy
search fallback and no alternative SKU can update a mapping in this mode.

Evidence is retained in the private, RLS-protected
`tesco_direct_canary_results` table, with a service-role-only run summary for
exact recovery and failure-reason reporting. `retailer_coverage_current` now
includes Tesco, and `main_retailer_comparison_coverage_current` reports products
covered by at least two and by all three main retailers. Production canary
results and any decision to scale remain pending deployment verification.

The production canary stopped on its first exact stored URL with HTTP 403 and
classified the response as an access challenge. The Vercel Dublin egress was
quarantined and direct retrieval was not scaled. No Pepesto credit was used.

## 48. Untouched Pepesto products cohort — 20 September 2026

Receipt analysis showed that the two 250-product preferred-URL runs overlapped
on 186 mappings, including 179 repeated non-successes. Repeating the same
selection was therefore the cause of much of the diminishing return. There are
2,104 unresolved exact Tesco mappings that no preferred-products run attempted;
558 of these already have fresh trusted prices at both other main retailers.

The products canary now selects up to 50 mappings from this untouched cohort,
preserving the existing demand/overlap ranking and exact stored-SKU acceptance
gate. It publishes one durable queue message and returns the run UUID
immediately. The paid response, cost and progress are persisted in a private
service-role-only batch table so queue redelivery can resume finalisation
without intentionally repeating the paid request. This does not use direct
Tesco retrieval or any legacy proxy integration.

Production run `pepesto_tesco_20260920143901`
(`97f092ea-8cd6-49ed-bd04-a3ce7545c751`) processed all 50 untouched mappings
asynchronously. Pepesto returned 22 shopping-list items but no candidate with
an exact requested stored SKU. All 50 were safely rejected, the run cost 32
cents and the balance moved from €21.02 to €20.70. The returned evidence shows
that `/products` ignored the preferred URLs for this residual cohort and fell
back to broad name alternatives. Do not scale or repeat this cohort.

The canary also exposed a pre-existing Tesco mapping-integrity issue. Across
the catalogue, 325 Tesco SKUs are assigned to more than one canonical product
(742 mapping rows). Current Tesco coverage contains 118 canonical rows but 114
unique retailer SKUs. Some duplicates are catalogue synonyms, while others are
materially invalid (for example red chilli mapped to a red bell pepper SKU).
Exact response-SKU matching cannot repair a bad stored mapping: Tesco mapping
identity must be audited and invalid rows cleared or re-resolved before further
coverage spending. No returned alternative may be promoted without full brand,
type, variant, size and pack agreement.

## 49. Tesco mapping risk audit baseline — 20 September 2026

A read-only production audit introduced a deterministic Tesco identity
classifier covering URL/SKU corroboration, brand and own-label status, product
type, variant, explicit measure, pack count, fresh/frozen state, material
formulation and generic canonical identities. Duplicate-SKU status is a risk
signal only: a group cannot be called a synonym without complete group-level
identity corroboration.

The live baseline remains 118 fresh canonical rows and 114 unique fresh Tesco
SKUs, but at least 12 current rows have deterministic material conflicts. These
include red chilli mapped to a bell pepper, 250g mushrooms mapped to 300g,
180g Muller Rice mapped to 170g, several pack-count conflicts, branded
canonicals mapped to Tesco or another brand, pizza mapped to a baguette,
semolina pasta mapped to flour and yogurt mapped to a yogurt drink. No mapping
or price was changed during this pass.

All 325 duplicate-SKU groups (742 mapping rows) were enumerated. Only one group
has the same normalised canonical term set, and it still fails brand/own-label
corroboration, so no group is yet accepted automatically as a genuine synonym.
Within fresh coverage, 29 rows use a SKU duplicated elsewhere in the catalogue.

The persisted evidence from Pepesto run
`97f092ea-8cd6-49ed-bd04-a3ce7545c751` was reused without another paid request.
None of its alternative SKUs passed the strict exact-replacement test. The next
step is to complete row-level classification of the non-equivalent duplicate
groups and the remaining fresh title-review cohort, then prepare a reversible
deterministic invalidation set before recalculating corrected coverage.

## 50. Tesco deterministic repair set — 20 September 2026

The row-level read-only audit is complete for all 29 fresh rows whose Tesco SKU
is duplicated elsewhere and all 23 fresh unique-SKU rows whose retailer title
does not contain every canonical term. The combined repair set contains 26
fresh material mismatches. It extends the first 12-row result with plain oil for
chilli-infused oil, onions versus breaded onion rings, powder versus granules,
wholemeal/free-range/organic substitutions, conflicting brands, yogurt
variant/pack changes, oyster versus boneless chicken thighs and materially
different fruit variants.

If all 26 mappings are invalidated, Tesco trusted coverage will correct from
118 to 92 canonical products and from 114 to 91 unique SKUs. Catalogue coverage
will move from 4.79% to 3.74%; using the current 1,681-unit demand denominator,
demand-weighted coverage will move from 50.86% to 38.13%. Main-retailer overlap
will correct from 803 to 794 products with at least two live retailers and from
78 to 67 with all three.

The prepared migration introduces a private, RLS-protected
`retailer_mapping_audit_decisions` table. Each repair stores the complete prior
mapping identity, current-observation timestamp, classification, reason and
evidence source before changing `url_status` to `failed`. SKU, URL, title and
historical observations remain intact. The mutation is guarded by the stored
identity so it cannot invalidate a mapping changed after the audit. A full
production transaction dry-run completed and was rolled back before release.

PR #171 then passed CI and preview verification and was merged at commit
`b7507cb90931143cd1e1d919fdea17c368aa33d2`. Production deployment
`dpl_5vZFcKCa6jUpxfcWL3po34RVZKZ7` reached `READY`, after which the audited
Supabase migration was applied. Verification found 26 decisions and 26 applied
actions, 26 audit-failed mappings and zero audited mappings leaking through
`latest_prices`.

The corrected live result exactly matched the dry-run: 92 trusted Tesco
canonical products, 91 unique SKUs, 3.74% catalogue coverage and 641/1,681
demanded units (38.13%). Main-retailer overlap is now 794 products at two or
more retailers and 67 at all three. Supabase advisors showed no new unindexed
foreign key; the private audit table intentionally follows the existing
service-role-only RLS-without-user-policy pattern. Vercel reported no recent
production runtime errors.

## 51. Strict Tesco candidate-discovery canary — 20 September 2026

The next Tesco recovery path is deliberately different from the exhausted
multi-product `/search`, `/catalog` and preferred-URL `/products` retries. It
selects only mappings invalidated by the deterministic audit and submits one
canonical identity per Pepesto search session. This removes positional
attribution guesses and caps each operator-confirmed request at five products.
Following explicit approval for more testing, observed same-day discovery spend
is capped at €1.20 by default.

Every candidate returned by `/retrieve` is persisted in the private,
service-role-only `tesco_candidate_discovery_evidence` table, including its raw
payload, URL/SKU, title, price, deterministic signals and classification. A
zero-candidate session is still remembered through the durable session record
and is not selected again automatically.

The replacement gate is stricter than the existing exact-stored-SKU refresh
gate. A new Tesco SKU may be applied only when exactly one distinct candidate
has a corroborated Tesco product URL/SKU, positive observed price, complete
canonical terms, exact explicit brand, size and pack agreement, and no product
type, variant, own-label, fresh/frozen or formulation conflict. Mapping repair,
price observation, audit decision and run accounting are committed atomically
by a service-role-only database function. Ambiguous, incomplete and conflicting
candidates remain evidence only.

The schema was executed successfully inside a production transaction and
rolled back before release, then applied after PR #173 passed verification and
production deployment reached `READY`.

The first three-product production submission cost 36 cents, but persisted
evidence showed that discovery had incorrectly inherited the ordinary refresh
query preference and sent each obsolete stored Tesco title instead of its
canonical identity. Five returned candidates simply reproduced or varied the
invalid mappings; all were rejected and no mapping or trusted price changed.
This is not a valid discovery-yield measurement. Candidate discovery now
explicitly queries the canonical name, with a regression test that preserves
stored-title preference only for ordinary exact-SKU price refreshes. The
operator endpoint has no same-day guard; its default observed-spend cap is
€1.20 and an optional run-count limit is available for one-shot scheduling.

The corrected canonical-query run
`pepesto_tesco_discovery_20260920191847`
(`36a98b6a-a0fd-4125-85f0-c62a87ddd25f`) submitted three independently
attributed searches for 36 cents. Credits moved from €20.34 to €19.98. It
returned exactly one candidate per query and recovered 0/3 exact replacements:
Fyffes loose bananas still returned the Tesco own-label SKU, the 180g Muller
canonical still returned the invalidated SKU without corroborating size
evidence, and Fitzgeralds wraps still returned H.W. Nevills wholemeal wraps.
All three were rejected and no mapping or trusted price changed.

Together, the invalid first run and corrected run cost 72 cents and produced
zero safe recovery. The temporary schedules were removed after each bounded
submission. Even with additional spend authorised, do not repeat this search
strategy across another cohort: corrected canonical queries still reproduce
the obsolete stored alternatives rather than discover defensible new SKUs.

## 52. Tesco Pepesto yield reconciliation — 20 September 2026

The apparent fall from 397/500 exact matches on 5–6 September to 19/250 on
20 September was primarily a request-shape failure, not loss of Pepesto's
Tesco transport. The historical `/search` contract accepted a `products`
array and returned ten independently attributable items for each ten-product
session. The current contract accepts a singular free-text `product` field.
When ten stored titles were joined into that field, each session returned only
one item: 25 sessions therefore produced 25 items for 250 nominal products,
and the other 225 were misleadingly finalised as failed despite never having
an independently returned result.

The old headline also requires an identity qualification. Exact response-SKU
matching proved agreement with the stored mapping, not agreement between that
mapping and the canonical product. The old cohort contains known material
mismatches. It must not be blindly reactivated.

The ambiguous legacy multi-product submission endpoint is retired. The shared
search adapter permits exactly one product per session, preserving attribution
for both trusted price refresh and bounded candidate discovery. `/search`
followed by the asynchronous `/retrieve` collector is the validated Tesco
price-refresh path. The synchronous `/products` route is not an operational
Tesco refresh route.

A new `proven_search_success` products cohort recovers only stale mappings
from historical Pepesto sessions that returned one item per requested product,
had a successful receipt, remain resolved, and pass the deterministic
canonical identity classifier including duplicate-SKU checks. Fresh mappings
are excluded. Selection remains demand-ranked, is capped at 50, requires an
explicit `proven-products-canary` confirmation, and supports a zero-credit
`dry_run=true` inspection before any queue message or Pepesto request is
created.

## 53. Tesco Pepesto search golden path restored — 20 September 2026

The corrected one-product-per-session `/search` canary returned 8 exact Tesco
SKU matches from 10 products. It cost 120 cents, moving the Pepesto balance
from €19.66 to €18.46. Two non-matches were rejected. This is consistent with
the earlier 397/500 exact-SKU baseline and confirms that the poor 2/50 result
from `/products` was specific to the wrong retrieval route, not a general loss
of Pepesto viability.

The single production operation is now `[ops] tesco pepesto search refresh`,
which targets `/api/workers/pepesto-tesco-search-refresh`. It requires explicit
confirmation, submits one product per search session, records observed credits
before and after, enforces a per-run spend ceiling and leaves result collection
to the existing ten-minute `/retrieve` worker. Paid submission remains manual;
there is no persistent paid schedule.

`/products`, `/catalog`, candidate-discovery and direct Tesco experiments are
not exposed as normal production refresh operations. The legacy ambiguous
submission endpoint returns `410` and points only to the search-refresh route.
The query builder and submitter both reject multi-product search requests, and
a regression test locks this attribution rule in place.

Operational confidence must remain split into two measures: exact response-SKU
agreement establishes product identity, while price freshness is a separate
claim. The 8/10 canary repeated the same numerical prices observed on
6 September, and four promotion flags lacked a corresponding previous price;
therefore freshness and promotion evidence require separate monitoring and
must not be inferred from SKU agreement alone.

## 54. Proven Tesco search refresh batches — 20 September 2026

The restored one-product-per-session Pepesto `/search` path was scaled through
two bounded production operations after the corrected 8/10 canary. PR #187
scheduled the first 50-product batch; run
`pepesto_tesco_search_20260920214644`
(`bd1fef45-3a4a-4652-8f92-69b37ebdccc1`) accepted 40 exact stored SKUs and
safely rejected 10. Observed credit moved from €18.46 to €12.46, an actual cost
of €6.00. Corrected fresh Tesco coverage increased from 102 after the earlier
paid experiments to 142/2,462.

PR #189 scheduled the requested next batch with the same 50-product and €6.00
ceilings. The identity-audited stale proven-success selector contained only 20
eligible products, so the operation submitted those 20 rather than broadening
into unproven mappings merely to fill the limit. Run
`pepesto_tesco_search_20260920222204`
(`e8678d31-2aed-4510-8148-fd085277cc13`) fetched all 20 in the next collector
pass, accepted 14 exact stored SKUs and safely rejected six. The run succeeded
at 70% yield. Credits moved from €12.46 to €10.06, an actual cost of €2.40.

The second operation added 14 distinct `pepesto_search` observations and
brought fresh trusted Tesco coverage to 156/2,462 (6.34%). Across the two scaled
batches, 54/70 products were accepted (77.14%) for €8.40. The six residual stale
products from the second operation remain ineligible for trust without a future
exact response; do not immediately repeat them merely to spend the remaining
balance. Price freshness remains a separate confidence dimension from exact SKU
identity. The fixed-date paid triggers were removed after collection; there is
still no persistent paid Tesco schedule.

## 55. Audited untried Tesco search cohort — 21 September 2026

After the two scaled corrected-search batches, the original stale
`proven_search_success` pool had been consumed apart from six products rejected
in the latest run. Repeating those six immediately would likely repay for the
same alternatives, so the selector now continues into a new safety-preserving
cohort instead.

Selection still prioritises independently attributable historical exact-search
successes. If fewer than the requested limit remain, it then fills from resolved,
stale Tesco mappings that pass the deterministic canonical identity audit as
`obsolete_mapping` or a fully corroborated `exact_synonym_duplicate`. Products
already tried by the corrected one-product workflow are ranked behind untried
audited mappings, including sessions that returned no item. This avoids immediate
paid retries while allowing future refresh once the broader untried pool is
eventually exhausted.

The response acceptance contract is unchanged: one product per Pepesto
`/search` session, asynchronous `/retrieve`, and an exact stored Tesco SKU in
a corroborated Tesco product URL before any price observation is trusted. The
fallback does not repair mappings, accept alternative SKUs or weaken brand,
variant, size, pack, formulation or duplicate-SKU safeguards.

## 56. Audited Tesco search scale validation — 21 September 2026

PR #191 deployed the audited-untried selector and PR #192 released one bounded
50-product operation through the corrected one-product-per-session `/search`
route. Run `pepesto_tesco_search_20260921172137`
(`b1333407-f9b3-40c1-b99a-a8d76d0aa615`) retrieved all 50 sessions, accepted
46 exact stored Tesco SKUs and safely rejected four. The run succeeded at 92%
yield. Credits moved from €10.06 to €4.06, an actual cost of €6.00.

Fresh trusted Tesco coverage increased from 156 before the operation to
202/2,462 (8.20%). Demand coverage is 836/1,681 units (49.73%). Across the main
retailers, 1,800 canonical products now have at least one live price, 841 have
at least two and 120 have all three. The fixed-date paid trigger was removed
after completion.

The validated next recovery tranche is 250 audited, previously untried
products, released as five separately accounted 50-product runs with a €6.00
ceiling each. At the currently observed 12 cents per product this requires
about €30; require a live balance of at least €35 before release and continue
to record actual before/after credit rather than treating that observation as
a permanent tariff. At the latest 92% yield, 250 products would add about 230
trusted prices and bring Tesco to roughly 432/2,462 (17.55%), but this is a
planning estimate rather than a promised result.

The `/retrieve` worker now checks up to 50 sessions per ten-minute pass instead
of 20 and has a 300-second runtime allowance. This reduces expected collection
for the five-batch tranche from roughly 130 minutes to about 50 minutes without
changing candidate extraction, exact-SKU acceptance, finalisation or failure
handling. Paid submission remains manual and no persistent Tesco paid schedule
is installed.

## 57. Tesco 250-product recovery tranche — 21 September 2026

A live zero-spend balance check confirmed €33.96 before release. PR #195 then
scheduled five separately accounted 50-product operations through the validated
one-product-per-session Pepesto `/search` route. All 250 distinct audited,
previously untried candidates were submitted and retrieved successfully:

- `pepesto_tesco_search_20260921204248`
  (`23aab187-26d8-486d-a700-147f2779e1e9`): 47 accepted, 3 rejected.
- `pepesto_tesco_search_20260921204518`
  (`a1463436-ba28-45df-8c62-1bc119618792`): 45 accepted, 5 rejected.
- `pepesto_tesco_search_20260921204823`
  (`ee2d8bee-235f-4974-96ec-8b16b141b65c`): 47 accepted, 3 rejected.
- `pepesto_tesco_search_20260921205127`
  (`f868643a-0325-49e9-b556-4433317f3577`): 46 accepted, 4 rejected.
- `pepesto_tesco_search_20260921205442`
  (`b1c79adc-74bc-4138-88a2-320f70d31924`): 39 accepted, 11 rejected.

The tranche accepted 224/250 exact stored Tesco SKUs (89.6%) and safely
rejected 26. All 250 Pepesto sessions returned and no retrieval session failed.
Observed credits moved from €33.96 to €3.96: €30.00 actual spend, exactly
matching the aggregate five-run ceiling.

Fresh trusted Tesco coverage increased by the same 224 products, from
202/2,462 (8.20%) to 426/2,462 (17.30%). Demand coverage remained
836/1,681 units (49.73%), showing that this tranche repaired audited catalogue
gaps rather than the currently demanded subset. Across the three main
retailers, products with at least one live price increased from 1,800 to 1,828,
at least two from 841 to 939 and all three from 120 to 218.

PR #196 removed all five fixed-date paid triggers immediately after submission;
the cleanup deployment reached production before retrieval finished. The free
ten-minute `/retrieve` worker completed the queue. There is no persistent paid
Tesco schedule. Exact response-SKU agreement continues to establish identity
only; price freshness remains a separate confidence measure.


## 58. Demand-first Tesco mapping-repair tranche prepared — 21 September 2026

The completed 250-product refresh lifted Tesco catalogue coverage but did not
change demand coverage. A live audit found 163 missing-demand Tesco mappings.
Only 19 were untried mappings with basic URL/SKU evidence, and deterministic
identity review rejects that apparent pool because the stored Tesco identities
contain material brand, product, formulation, measure or pack conflicts.
Repeating the normal refresh selector would therefore continue into
zero-demand catalogue gaps rather than safely improve household-list coverage.

The next safe tranche is instead the remaining 20 untried mappings already
invalidated by the deterministic risk audit. All 20 are tied to current demand,
representing 67 demanded units. Candidate discovery searches by canonical
identity, persists every candidate, and permits a mapping and price update only
when one exact replacement SKU passes the full brand, type, variant, measure,
pack, formulation and URL/SKU checks.

The protected candidate-discovery route now supports an explicit
`demand_only=true` cohort of up to 20 products, a caller-supplied spend ceiling
hard-limited to 240 cents, and `dry_run=true` inspection before any run, credit
lookup or Pepesto request is created. At the currently observed 12 cents per
one-product search, the complete tranche is expected to cost €2.40. Treat that
as a bounded current-tariff estimate and continue recording actual credits
before and after the run. No paid schedule is installed.


## 59. Demand-first Tesco mapping-repair result — 22 September 2026

PR #199 released the prepared 20-product demand-only candidate-discovery
tranche. Run `pepesto_tesco_discovery_20260922114211`
(`3240abfb-78b6-4037-bf4c-68a2b128dee6`) submitted and retrieved all 20
one-product Pepesto search sessions. Credits moved from €3.96 to €1.56, an
actual cost of €2.40 matching the run ceiling.

The operation persisted 40 candidate rows across 16 products; four products
returned no candidates. Nineteen candidate rows across eight products were
material mismatches and 12 rows across nine products were ambiguous. Two
products produced nine individually exact-looking candidates, but each had
multiple qualifying SKUs: seven materially different chicken-thigh products
for the underspecified `Chicken Thighs` canonical and both white and wholemeal
six-pack pitta for `Pitta Bread 6 Pack`. The single-SKU finalisation rule
correctly rejected both groups rather than guessing a variant.

No mapping or price was accepted. Tesco coverage therefore remained
426/2,462 (17.30%) and demand coverage remained 836/1,681 units (49.73%).
The 20 products are now recorded as attempted discovery evidence and must not
be repaid for without new deterministic identity evidence or a canonical
product-definition repair. PR #200 removed the fixed-date paid trigger after
submission; no persistent paid Tesco schedule remains.

## 60. Deterministic canonical repair from persisted Tesco evidence — 22 September 2026

The 20-product demand-first evidence was reconciled against Dunnes and
SuperValu identities without another Pepesto request. Only `Pitta Bread 6
Pack` had enough cross-retailer evidence for a deterministic repair: the
existing SuperValu SKU/URL explicitly identifies the product as white pitta,
which resolves the otherwise ambiguous white-versus-wholemeal Tesco pair.

The canonical is clarified to `White Pitta Bread 6 Pack`, including its eight
existing list-item units. Tesco is restored to exact SKU `254945564`, `Tesco
White Plain Pitta Bread 6 Pack`, with the persisted €0.88 observation from run
`3240abfb-78b6-4037-bf4c-68a2b128dee6`. The wholemeal SKU is retained as
rejected evidence with an explicit variant conflict, and the prior mapping is
preserved in `retailer_mapping_audit_decisions`.

The other 19 products remain unresolved because their persisted candidates do
not prove exact brand, type, variant, measure, pack or formulation identity.
No further Pepesto credit was spent and no paid schedule was added.

## 61. Structured-quantity Tesco demand repairs — 22 September 2026

The wider missing-demand backlog was reconciled against persisted candidate
payloads and Dunnes/SuperValu identities without another Pepesto request.
Structured candidate quantity is now part of deterministic replacement
classification, allowing `pieces=1` to corroborate the otherwise omitted
`loose`/single-item wording while still rejecting multi-piece packs.

Three further mappings had sufficient exact evidence. `Loose Pink Lady Apples
1 Pack` maps to Tesco SKU `284182372` at €0.60 and `Loose Aubergines 1 Pack`
maps to Tesco SKU `266344796` at €0.85; both persisted candidates explicitly
report one piece. The branded Dr. Oetker canonical is corrected from pizza to
`Dr. Oetker Bistro Pepperoni Baguettes 2 Pack 250g`, matching both the Dunnes
identity and existing Tesco SKU `260285673` with its prior trusted €2.00
Pepesto observation.

All prior mappings and evidence decisions remain auditable. Other candidates
remain unresolved where brand, type, variant, formulation, measure or pack
identity is not exact. No Pepesto credit was spent and no schedule was added.

## 62. On-demand private GA4 traffic report — 26 September 2026

The production service-account connection in `src/lib/google-analytics.ts`
remains configured in Vercel. The August traffic assessment used a temporary
public endpoint and cron that were removed after use; there was no surviving
on-demand report route. Do not assume the GA4 connector itself is an invocable
report without a deployed entry point.

The deployed read-only operation `[ops] analytics traffic report` uses the
existing owner-authored GitHub issue dispatcher and a `CRON_SECRET`-protected
route. It compares the last 14 complete GA4 property days with the preceding
14 days and returns daily activity, source/medium, landing pages and event
counts. The response is stored in the private `ops_manual_dispatches` table;
the public dispatcher returns only status and dispatch ID for this operation,
including idempotent replays. The operation sends no personal or credential
data to public logs. After deployment, create a fresh owner-authored issue with
that exact title, call `/api/ops/dispatch?issue=<number>`, and read its private
response through the database. PR #219 was merged as `68ca948`, the Vercel
production deployment reached READY and issue #220 ran successfully. The
private report is in `ops_manual_dispatches` dispatch
`4d8632d2-52e5-4d05-838a-b651a8ecc91c`.

For 12–25 September, GA4 counted 1,241 sessions and 1,109 new users, versus
668 sessions and 580 new users in the preceding 14 days. The `/contact`
landing page accounts for 538 sessions, the comparison landing page 138 and
home 99. GA4 reported 68 signup prompt views and six `signup_started` events;
`keyEvents` was zero. The database has no new subscriber from 19–25 September;
two signup verification emails were sent on 20 and 21 September with no
signup-source verification link open. A controlled registration on 26
September did receive the email and completed the protected session. The
Supabase egress quota outage on 22–23 September is not a complete explanation
for the earlier registration stop. GA4's client completion event is missing
despite server-confirmed registrations, so use `subscribers` and
`agent_events` as the registration source of truth until GA4 is verified.

## 63. Registration funnel recovery — 26 September 2026

PR #221, merged as `fe96006`, extended the private report with `/contact`
daily and source breakdowns. The production deployment reached READY and the
second owner-authorized dispatch through issue #220 succeeded as
`fc88f227-1af9-4e2a-bf56-218d8ad76c57`. All 538 `/contact` landing
sessions in the 12–25 September report were classified as `(direct) / (none)`;
184 were engaged sessions. The surge begins on 17 September (40 sessions),
then 91 on 18 September and 57–76 a day on several subsequent days. This is
not evidence of qualified household interest, but GA4 alone cannot establish
whether visits were automated. Do not add a shopper signup prompt to the
partnership/contact page on this evidence alone.

The release initializes the GA4 tag queue before hydration and gives the
verified signup completion event callback up to 1.2 seconds before redirect.
This improves client delivery but is not a substitute for a verified
server-side conversion record. The email link is valid for 30 minutes rather
than 15, with consistent email and UI copy, a prompt to check Updates/spam
and an explicit retry option. Existing rate limits remain in place. The
production sign-in page returned HTTP 200 and the protected analytics route
returned HTTP 401 without credentials. A fresh real-user signup and GA4
completion event have not yet been observed after the release; continue using
`subscribers` and `agent_events` as the registration source of truth.

## 64. Contact landing route — 26 September 2026

The `/contact` page appears in public search results, although GA4 classified
all 538 sessions landing there on 12–25 September as direct traffic. Indexing
alone does not establish the cause of the spike. To test whether these visits
include shoppers, move the existing contact form to `/contact-us`, update the
footer and vendor contact links, and add the new canonical URL to the sitemap.
Temporarily redirect `/contact` to the agent homepage with `?entry=contact` so
GA4 can distinguish old-link traffic from normal homepage landings. PR #223
merged as `0340ecf`; the production deployment reached READY. Live checks
confirmed `/contact` returns HTTP 307 with `Location: /?entry=contact`, the
marked homepage returns HTTP 200, and `/contact-us` returns HTTP 200 with its
canonical and footer link. Keep the redirect reversible and compare those
landing sessions with agent starts and verified registrations before treating
the traffic as qualified demand.

## 65. Immediate acquisition and signup improvements — 26 September 2026

The 14-day GA4 increase of 573 sessions included 536 additional `/contact`
landings compared with the preceding 14 days. Excluding that page leaves 703
sessions versus 666, about 5.6% growth. The next decision needs an organic
source-to-landing breakdown and a report on events for sessions redirected
from `/contact` to `/?entry=contact`. Extend only the private on-demand report
with these aggregate dimensions; the redirect report includes the partial
current day and must not be compared directly with complete-day totals.

The comparison landing page is a meaningful existing shopper entrance. Offer
one-tap weekly-shop, budget and dinner tasks alongside its free-form agent
request, measuring the selected action in `landing_agent_started`. Keep the
visitor's first agent answer available before the email gate. For signup
emails, distinguish the subject and message from ordinary sign-in, making the
saved conversation and next step explicit. Observe subsequent prompt-to-email,
email-to-verification and verified-subscriber counts before claiming uplift.
PR #225 merged as `0d97777`; CI and preview passed and the production
deployment reached READY. The private dispatch above returned HTTP 200.
Its new `organic_landings` list has 126 Google organic sessions on the main
comparison page, 40 on home and a long tail of product pages. The new
`redirected_contact_events` list was empty on the same partial day; that is
not yet an outcome measure. Preview showed the comparison-page task buttons.

## 66. Product search handoff — 26 September 2026

The expanded private GA4 report ran successfully after PR #225 as dispatch
`987c7be5-a7c5-4bb2-b9ca-5e7b9d3cddbf`. In the last 14 completed days,
126 of 409 Google organic sessions landed on the main comparison page; the
homepage received 40, then product pages formed a long tail, led by chicken
mince with 14. The comparison-page one-tap tasks target the largest existing
organic entrance. The product template's price-panel CTA currently links to
the plain homepage, losing the viewed product. Carry the product and its
landing path into the agent prompt, and offer one-tap add, alternative and
watch tasks in the existing product agent card. This changes the journey for
existing indexed product pages; subsequent agent starts and verified signups
still need measurement before claiming an uplift. PR #226 merged as `aca3676`
after CI and preview passed. The production deployment reached READY, and
`/browse/chicken-mince` rendered the three tasks and a price-panel link whose
agent prompt includes `Chicken Mince` and the product landing path.

## 67. Growth shortcut rollback — 26 September 2026

At the owner's request, PR #228 reverted PRs #225 and #226. Main and the READY
production deployment were verified at `c1fb33b` before this work. The added
comparison/product shortcut buttons, product price-panel handoff, signup copy
and extra analytics report dimensions were removed. Sections 65–66 describe
historical work, not the current interface. Registration reliability work in
PR #221 and the `/contact` redirect in PR #223 remain deployed. No conversion
uplift was established for the reverted shortcuts.

## 68. Useful weekly-shop landing page — 26 September 2026

The owner approved improving `/cost-of-weekly-shop-ireland` while retaining its
search intent, public answer and canonical URL. The old page returned HTTP 200
with a zero-item basket, three €0.00 totals and a false Tesco cheapest label.
Its shared `getAllLatestPrices()` helper performed one unpaginated PostgREST
read: the live REST response returned only 1,000 of 2,480 trusted price rows.
Filtering those truncated rows to products present at all three main retailers
left none of the fixed 53 basket items. A complete read still would not price
all 53 products; pagination and honest coverage are separate requirements.

The shared reader now follows deterministically ordered pages until exhausted,
deduplicates by canonical ID/store, and publishes/caches a result only after
all pages succeed. Existing dependency retries and the bounded last-known-good
fallback remain; raw observations are never a fallback. Regression tests cover
the API cap, shorter server caps, equal names with different IDs and failure
of a later page.

The landing page retains its URL, weekly-cost title/H1, canonical, crawlable
content and related links. It now renders a 17-product example with explicit
quantities, observation dates and actual retailer product names. Quantities can
be changed or set to zero; displayed subtotals and coverage recalculate in cents.
Missing prices are not zero, incomplete totals are null, and no blanket cheapest
retailer claim is made. The example is explicitly not an average household
spend or a complete weekly meal plan. Some catalogue matches differ in brand or
specification; their retailer names are exposed rather than advertised as
identical products. Known ambiguous pack examples such as loose bananas and
mixed peppers were not chosen for this reference basket. No mappings, prices
or retailer jobs were mutated by this work.

A household form collects adults, children, optional budget and shopping needs,
and optionally includes the selected example lines. It enters the existing Eve
flow, which grounds proposed prices and supports registration to save the shop.
There is no new planner/model path. A single-use, 30-minute session-storage
handoff keeps household text out of query strings/referrers/GA page URLs; only
aggregate entry metadata is tracked. Existing URL-based entry paths remain
compatible. The page revalidates every 30 minutes rather than 12 hours; each
render also excludes example observations outside the seven-day boundary.

The available tools do not expose the site's Search Console property or query
performance. Do not claim a measured ranking baseline or guaranteed SEO uplift.
The pre-release HTML/metadata and the dated GA4 observations in sections 62–66
are the available baseline. Search Console query, click and position comparisons
remain unverified. Track subsequent `landing_agent_started` and `agent_started`
with this landing path, then server-confirmed registrations in `agent_events`;
GA4's completion-event limitation remains as recorded in section 63.

PR #229's initial commit `77c5595` passed release CI (build, tests, behavioural
gate and lint), and its Vercel preview reached READY. TypeScript also passed
locally. Preview HTTP 200 and server HTML contained the public prices, coverage,
editable quantities and guide. Default subtotals were Tesco €16.79 (8/17),
Dunnes €33.97 (11/17) and SuperValu €41.52 (14/17). Browser quantity/removal
changes recalculated correctly. A 2-adult/1-child/€100 request preserved the
selected quantities and existing-supplies notes, cleared the handoff URL,
produced structured household shops and reached the existing save/signup form.
The server recorded `agent_started` against this landing path. No signup email
was sent and no new registration was created during this check.

The completed agent response took several minutes. It also exposed pre-existing
catalogue/agent quality issues: a fresh-banana request matched a baby snack,
the prose flagged that mismatch while the structured proposal still included
it, and two successive proposal versions remained visible. These are separate
follow-ups; this page fix does not claim to repair catalogue matching or agent
response speed. The visible handoff text now uses product names and quantities
without exposing internal catalogue IDs. Production verification remains a
release gate; a READY preview alone is not proof of a successful release.

PR #229 merged as `bf02e779`. Production deployment
`dpl_DnEQJheu8PgzMRkCqUcJbZC7386X` reached READY on that commit; live HTML and
browser checks confirmed the public example, editable quantities, coverage and
household form. The catalogue and agent follow-ups below are separately scoped.

## 69. Household-shop response and product identity — 26 September 2026

The owner approved the follow-up after the weekly-shop journey exposed slow
responses, a banana/snack mismatch and duplicate proposal cards. Baseline main
and production were verified at `bf02e779`; Supabase had 2,480 trusted prices
(Tesco 539, Dunnes 920, SuperValu 1,021). The previous diagnostic guest session
for two adults and a €100 weekly budget took 121.496 seconds. It made two
`present_household_shop` calls and 20 individual `resolve_product` calls,
exhausting the ten-call expensive-tool budget. The two proposals had 9/29 and
19/29 priced lines. Tool execution itself was under two seconds per proposal;
five model steps consumed 158,463 cumulative input tokens. The repeated full
tool results and unnecessary second resolution pass were the main observed
amplifiers, rather than evidence of a slow database.

Keep the existing Eve runtime and batch resolver. Normalise ordinary pack
wording (`1kg bag`, `dozen`, `sliced pan`) and prefer clear pack-aware matches
without relaxing the minimum score or ambiguity gap. Explicit product-type,
measure, pack and variant contradictions are rejected in catalogue resolution
and household grounding. These checks catch known material conflicts; their
absence is not proof that every catalogue mapping is correct. Ambiguous needs
remain unresolved, missing prices stay missing, and incomplete basket totals
remain null. The model receives a compact coverage summary through Eve's
`toModelOutput`; the durable tool result still contains the complete native
shopping card. Instructions finish after presentation instead of doing one
lookup per missing line or repeating the basket in prose.

Only the latest completed proposal within each user turn is displayed. Earlier
turns remain in conversation history, partial/invalid revisions are ignored,
and autosave waits until the turn finishes. Memoising parsed proposals prevents
unrelated React renders from aborting/restarting persistence. The registration
invitation also waits for the completed first answer.

Two exact stored mappings were confirmed wrong: SuperValu SKU `1709524003`
mapped fresh `Mini Bananas` to Ella's Kitchen banana mini puffs, and Dunnes SKU
`100750899` mapped `Bananas Loose` to a five-banana organic pack. The guarded,
reversible SQL in `supabase/operations/2026-09-26-quarantine-banana-mappings.sql`
preserves each prior mapping in the existing private audit table and invalidates
only the unchanged erroneous mapping. A transaction dry run returned exactly
those two rows, both excluded from `latest_prices`, and was rolled back.
The same transaction was then committed and independently checked: both
erroneous mappings are absent from `latest_prices`. Trusted row counts are now
Tesco 539, Dunnes 919 and SuperValu 1,020 (2,478 total). No observation or prior
mapping was deleted, and no retailer refresh or paid retrieval was triggered.

Local validation passed 288 tests across 44 files, TypeScript and lint. New
regressions cover banana/snack and pack conflicts, ordinary pack wording,
latest-proposal selection and compact model output. Preview latency, final
release checks and production verification remain pending;
do not claim a measured speed improvement or conversion uplift yet.

PR #230's first preview exposed an additional lifecycle defect: capability
instructions were selected from `ctx.messages` at Eve `turn.started`, before
the current delivery entered history. The first request therefore received
only the fallback product module, and the repeat-lookup loop persisted despite
the new household guidance. Eve 0.39.0 documents this ordering. Capability
selection now runs in the supported HTTP channel `onMessage` hook against the
actual incoming text/parts, returning application-owned guidance as request
context and preserving `defaultEveAuth`. The stable core and protected-tool
checks are unchanged. Instructions remain modular; historical instructions
are no longer mistakenly treated as the current turn's intent. Regression
checks cover the first weekly-shop delivery and structured text input.

The next preview (`57d9f3e`) finished the same request in 79.238 seconds, with
one household-shop call and no individual product lookups (three model steps,
41,818 cumulative input tokens). It proposed 30 lines with 18 priced; this is
a single diagnostic comparison, not a latency SLA or conversion result.
It also exposed an unconfirmed six-pack being assigned a single-item price.
Grounding now requires positive evidence for a requested pack count/measure,
rejects multipack-versus-loose contradictions in both directions and recognises
bare egg counts. Unknown packs stay unpriced. The input schema explains the
required unresolved-need field and distinguishes purchase quantity from the
contents of one unit. Compact output labels incomplete budget assessments as
unconfirmed. The four-item browser check reached one native card and the
registration invitation; no signup email or account was created.

The final pack regressions bring local validation to 294 tests across 44 files;
TypeScript and lint pass. Final preview and production checks remain release
gates. Signed-in autosave selection is covered by regression tests; the live
checks use guest sessions and do not create an account solely for testing.

Commit `c3472de` passed release CI and reached a READY preview. The final
diagnostic asked one permitted dietary clarification, then completed the shop
in 75.056 seconds after the answer: one `present_household_shop` call, no
individual lookups, 36 proposed lines, 16 priced and €45.67 explicitly described
as a partial subtotal. Bananas were six individual units; unconfirmed salmon
packs remained unpriced. This is not directly comparable to the one-turn
baseline because it used a clarification. Validation also exposed the wording
`one 2L bottle` against a six-bottle offer; the final guard recognises explicit
single containers and written units such as `2 litre`, with regression cases.
Production verification remains a release gate and will be recorded on PR #230.
Final local validation passes 296 tests, TypeScript and lint.

PR #230 merged as `a6349a8`; production deployment
`dpl_FrVahwWvjvaRDfiBKuHbzAqSf1xa` reached READY with both public domain aliases.
The weekly-shop landing returned HTTP 200 with its existing canonical and public
example. Both quarantined mappings remained outside trusted prices.
The production five-item check displayed one card, six individual bananas, an
explicitly incomplete subtotal and the registration form; no email was sent.

## 70. Spaced unit parsing follow-up — 26 September 2026

That production check also exposed a false negative: after converting `2 litre`
to `2 l`, the existing retailer pack parser interpreted `2 l bottle` as two
bottles. Join numeric measures to their units before pack-count parsing so a
valid 2L milk offer remains eligible. This does not relax differing measures
or single-versus-multipack conflicts. A grounding regression verifies one
`2 litre bottle` at the trusted €2.25 price. The fix is separately gated through
CI and production verification; the earlier production result is not treated
as final success while this known regression remains.

PR #231 merged as `cdc26087`; production deployment
`dpl_A2t1Jfius62Z3D5Zm8576X9h6Kkj` reached READY with both public aliases.
The five-item guest check priced milk at €2.25, carrots at €1.45, a dozen eggs
at €4.35 and six loose bananas at €1.86. One card displayed an explicit €9.91
subtotal for 4/5 lines, with the unconfirmed individual water bottles excluded.
The registration prompt followed completion; no email or account was created.

## 71. Search landing shopping workspace — 26 September 2026

Sprint 2 of the traffic/registration work targets the existing organic entrance
`/compare/supermarket-prices-ireland`. Baseline GitHub main and READY production
were verified at `cdc26087`; Supabase still returned 2,478 trusted offers. The
page had a prefilled prompt redirect and static price examples, with no way to
select products or edit a shop there. The shortcut-button releases remain
reverted; this work introduces a functional shopping workspace instead.

Visitors can search the currently priced catalogue, add up to 50 exact canonical
products, change quantities from 1–20, remove lines and immediately see retailer
coverage and subtotals. Products with one retailer remain useful; three-retailer
overlap is not an entry requirement. A bounded public search route returns at
most eight products, or refreshes up to 50 exact selected IDs. Both search and
the crawlable initial examples use the existing fully paginated `latest_prices`
reader, the seven-day boundary and explicit identity-conflict checks. Unmarked
canonical single units cannot show a retailer multipack price. Empty and
unpriced lists have no numeric total, and incomplete store totals remain null.
Retailer names, dates and price exclusions remain inspectable.

The visitor supplies household size, optional budget and free-form needs. The
default request keeps to their list; completing the rest of the week is an
explicit option. Review continues through the existing Eve runtime and native
shop/save invitation. Household text and selected quantities travel via the
existing single-use session handoff, never a prompt query string. A separate
30-minute tab-local draft preserves intentions when returning to the page;
stored offers/prices are discarded and refreshed. Persistence still requires
registration and existing server grounding. This is not a second planner or
retailer checkout path, and it does not complete sprint 4's email verification
and cross-device continuation audit.

`shop_builder_edited` records aggregate action/count metadata, and
`landing_agent_started` identifies the builder, selected count and landing path.
No product query, shopping text, budget value or household detail is included
in those events. The URL, title, canonical, H1 and public price evidence remain;
the page adds useful crawlable comparison guidance and related links. ISR is
30 minutes, consistent with the weekly-shop page. No mapping, schema or retailer
job is changed, and no ranking or registration uplift is claimed.

Focused validation passes 15 tests covering identity/price truth, canonical-ID
separation, quantities, request scope, bounded search and draft expiry/restore.
The full local suite passes 306 tests across 46 files; TypeScript and changed-file
lint pass. Release CI, preview interaction and
production confirmation remain release gates and will be recorded on the PR.

PR #232 merged as `f3ac83f7`; production deployment
`dpl_4EuUkBUAcfbQdsyQh4EqvytNpjpF` reached READY with both public aliases.
Preview verified add/remove/quantity editing, draft restoration, household and
budget preservation, one completed agent shop and the save/signup invitation.
Production verified the public page, catalogue search, editing and totals.
No signup email or account was created. These checks complete sprint 2; the
full email-verification continuation remains sprint 4.

## 72. Product search coverage and useful catalogue discovery — 26 September 2026

Sprint 3 starts from GitHub main and READY production `f3ac83f7`. Supabase still
has 2,478 trusted offers (Tesco 539, Dunnes 919, SuperValu 1,020) for 1,248
canonical products. The old product-page/sitemap rule required resolved mappings
at all three main retailers: 1,029 products qualified, while 325 products with
fresh trusted offers were excluded. Category pages additionally rebuilt prices
from raw observation history, required all-three overlap, and did not link
individual products. The browse directory read an unpaginated mapping subset,
linked unavailable product routes and displayed blurred zero-price placeholders.

The public pre-release sitemap returned only 29 product URLs, despite the live
mapping-based eligibility count of 1,029. HTTP checks confirmed that the Andrex
four-roll and Baby Spinach 90g URLs returned 404, while Chicken Mince returned
200. Distinguish this observed public sitemap from the larger theoretical
eligibility count; neither is a measurement of Google's indexed-page count.

A shared public catalogue now joins canonical identities to the same guarded
`latest_prices` evidence used by the shopping workspace. One currently trusted
retailer is sufficient. Metadata records are fully paginated in stable ID order;
a failed page aborts the read rather than publishing a partial catalogue. Only
metadata is persistently cached; freshness/identity eligibility is recalculated
when pages render. Price reads retain the existing bounded cache/resilience
policy. Product pages, categories and the sitemap revalidate every 30 minutes.
Product pages use on-demand ISR instead of rebuilding the whole catalogue per
product during deployment. CI's existing explicit placeholder environment may
return an empty catalogue; preview and production cannot use that exception.

The guarded snapshot yields 1,230 products with prices across 24 categories,
including 317 products excluded by the previous publishing rule. The new sitemap
lists those currently priced products with actual observation/template dates,
replacing the blanket June date. Existing canonical product URLs remain valid
when prices expire: they show missing prices, related products and an editable
add-to-shop action. They are not redirected or marked noindex. The sitemap
omits 116 previously eligible products currently without a guarded price; their
pages remain accessible. Existing names/slugs are preserved. Future equal-name
collisions receive distinct ID-suffixed URLs rather than merging price evidence.

The shop/category directory links to crawlable product pages and adds the six
previously omitted categories (Baby, Chilled, Pet Care, Oils, Seasoning, Stock).
Canonical category names/slugs share one configuration. Historical browse
category queries and space/ampersand category paths redirect to their canonical
category route. `/browse` offers server-rendered product search and pagination;
search-result queries are noindex/follow, ordinary pagination self-canonicalises.
There is no signup gate for this public price evidence.

Product pages display exact retailer names, observed dates, source links and
explicit missing-price states. Product JSON-LD only includes visible, guarded
offers. Unverified stock availability and invented future promotion-end dates
are removed; category ItemList markup links to actual product URLs. Existing
nutrition remains retailer-labelled and is included only for a current matched
retailer product. Price claims do not promise national cheapest-store status.

An add-to-shop quantity form preserves the existing draft's household, budget,
notes, products and quantities, enforces 50-product/20-unit limits, and reloads
current prices in the existing workspace. Only intentions enter session storage.
The original product landing path continues through the agent handoff for funnel
attribution. `product_added_to_shop` records the public landing path and item
count; no shopping notes, budget or household details enter this event. Existing
Eve grounding, save and registration paths are reused; no email flow is changed.

Validation exposed two existing identity errors: Chicken Mince had a Dunnes
Turkey Breast Mince offer, and ordinary `100% Pure Honey` had a specialist Manuka
Honey offer. Shared identity checks now reject explicit meat-species conflicts
and ordinary/manuka contradictions, including in the builder/household guard.
The chicken URL remains available with missing prices. No catalogue row, mapping,
observation, schema, paid retailer job or schedule was changed. These guards catch
known contradictions, not proof that every historic mapping has been re-audited.

Local validation passes 314 tests across 47 files, TypeScript, changed-file lint
and diff checks. New regressions cover single-store eligibility, stale/zero/pack
exclusions, the observed identity errors, stable URLs without prices, equal-name
identity separation, truthful schema, category aliases and draft preservation.
Preview interaction, release CI and READY production verification remain gates;
final deployment and live evidence will be recorded on this sprint's PR. Search
Console query/position access remains unavailable: no indexing, ranking, traffic
or registration uplift is claimed from publishing more eligible pages alone.

PR #233 merged as `968d2304`; production deployment
`dpl_MaoG8VGucQWUVB1aJKYhKBq7MysC` reached READY with both public aliases.
Preview and production confirmed the catalogue/category/product routes, the
expanded sitemap, stable existing URLs and product quantity handoff. Preview
also confirmed preservation of an existing household draft through one completed
agent shop and the registration invitation. CI passed all 314 tests. Sprint 3 is
complete; email-verification continuation remains sprint 4.

## 73. Catalogue copy should sell usefulness, not catalogue size — 27 September 2026

Paul explicitly asked not to highlight the number of products to visitors: the
current catalogue size is not a selling point and may discourage registration.
This is a durable copy preference for public catalogue and category discovery.

The catalogue hero now focuses on finding food and household essentials, checking
prices and pack sizes, and adding what the household needs. Category cards and
category introductions no longer advertise product totals. The introductory
coverage disclaimer is removed; each product still shows its actual retailer
prices, checked dates and missing-price states where those help a shopping
decision. Search and browse results use neutral labels without product totals;
pagination retains the current page and Previous/Next links without a total.
URLs, headings, metadata, category descriptions, crawlable links, sitemap and
accurate structured data are preserved. The category directory no longer reads
the complete priced catalogue merely to calculate presentation counts.

Before this follow-up, GitHub main and READY production both remained `968d2304`.
A read-only Supabase check returned 2,476 trusted price rows for 1,248 canonical
products. No database, retailer refresh, matching, registration or agent-flow
changes are part of this copy update. Release checks and live confirmation will
be recorded on the PR.

PR #234 merged as `37ad3615`; production `dpl_FTZ6uYYY93picNTrb3nNoMFsYt1M`
reached READY. Live catalogue, category and browse checks confirmed the copy
change and preserved navigation/canonicals.

## 74. Registration and guest-shop continuity — 27 September 2026

Sprint 4 starts from verified GitHub main and READY production `37ad3615`.
The existing email token held account details only. Guest Eve state lived in
origin-local browser storage; another browser/device had no state to transfer.
An existing account's saved/local chat could replace the new guest journey, and
the restored transcript was not persisted as an account chat until another turn.
The sign-in form also sent a default household of two, overwriting existing
subscriber family size. These are observed implementation gaps, not proof of
which issue caused any particular visitor to abandon registration.

`/api/subscribe` now stages a bounded snapshot before sending the email. The
private `registration_continuations` table binds an opaque UUID to an HMAC of
the normalized email, with RLS and service-role-only table/function grants.
The email token carries the UUID, never the transcript or household details.
Snapshots expire after 24 hours; email links still expire after 30 minutes.
An expired, correctly signed link may lead to a fresh email request for the
same snapshot, but never authenticates on its own. Resend checks both email
binding and expiry. Automated cleanup runs on registration requests and the
existing daily protected agent-task job; claimed temporary content clears
immediately. The privacy page describes this temporary transfer.

After verification sets the existing HttpOnly session cookie, the completion
screen calls an authenticated restore route. A transaction locks and claims the
handoff, checks subscriber/email ownership and creates exactly one existing-style
account conversation. Replays return the same chat. The screen opens `/?chat=...`
and exposes a retry if restoration fails, rather than silently opening an older
chat. Requested chats load directly under the existing ownership check. Guest
events preserve the native card and display history; guest runtime session IDs
and client account claims are discarded. The first signed-in message starts an
authenticated Eve session with bounded, explicitly untrusted prior conversation
and shopping intentions as supported client context. Prices remain server-grounded.

The existing structured-shop save route still reprices before its first write.
An account/proposal uniqueness key prevents repeated links, reloads or concurrent
requests from creating duplicate shops. Autosave cache keys are account-scoped,
the shop links to the owned conversation, and a failed save has a working retry.
Sign-in preserves an existing family size; new registrations derive it from a
validated household shop when available. Registration prompts explain the free
account/save benefit and email confirmation step, and email copy follows the
actual saved-shop/conversation intent. Forms wait for a completed agent response.

Server events distinguish email sent/failed, verification opened/expired,
registration completed, continuation restored/failed and first shop saved.
The omitted client event types `signup_email_engaged` and `sign_in_started` are
accepted, and blocked browser storage no longer stops analytics or submission.
No transcript, household requirements, budget or bearer token enters analytics.
GA completion remains supplementary to the server-confirmed registration event.

Validation: 323 tests across 49 files, TypeScript, changed-file lint and diff
checks pass. New route tests exercise the real email-token/cookie/restore/save
handlers with an isolated email sink and database double; they cover another
browser with no local storage, new/existing accounts, duplicate save, expired
and forged links, fresh-link recovery, staging failure and provider rejection.
The migration also passed isolated Postgres assertions for service-role access,
denied browser-role access, email/account binding, expiry, single claim/event,
temporary content removal and account-scoped save uniqueness. No test account
or verification email has been created in production. Database application,
release CI, preview UI and READY production checks remain release gates and
will be recorded on the PR; real inbox delivery and conversion uplift are not
established by isolated flow tests.

Database migration `20260927081635_registration_continuations` was applied
successfully. The repository migration filename follows that database-assigned
version. Live checks confirm RLS enabled, no anon/authenticated SELECT or RPC
EXECUTE permission, service-role access, a rejected unowned claim and the unique
saved-shop index. No pending handoff rows or test accounts were created. The
security advisor reports only the expected informational no-policy notice for
the new service-only table; no browser policy is appropriate to this design.

PR #235 merged as `c6b56305`; production `dpl_5gSJPENNg7CxVEBwe772TWAyZj2B`
reached READY with both public aliases. Live guest-shop/save copy, expired-link
recovery, unauthenticated restore rejection and invalid-token/no-cookie checks
passed. All 323 tests passed. No production test account/email was created.

## 75. Price-backed homepage example and editable handoff — 27 September 2026

Paul approved replacing the existing illustrative `#sample-shop` section below
the homepage agent, not adding another banner, generic prompt row or new SEO
landing page. The baseline main and READY production were `c6b56305`; a read-only
Supabase check returned 2,476 trusted offers. No retailer job, mapping, schema,
account, email or paid promotion is changed by this work.

The household-essentials example uses stable canonical identities and quantities,
with current prices from the existing fully paginated `latest_prices` reader and
the shopping-workspace freshness/identity/pack guards. It chooses one retailer by
coverage, then subtotal; it does not combine stores into a one-store total or
claim national cheapest status. Actual retailer names, quantities, check dates and
line totals are visible. The full list expands in place. Missing prices remain
explicit and prevent a complete total; no-data/dependency failure retains the
unpriced intentions without a numeric zero or taking down the agent homepage.
The server section streams independently behind Suspense. No price or total is
hardcoded. The example is labelled a starting basket, not a full week's meal plan
or an average household spend. The two-adult/one-child/€100 context is editable.

`Make this shop yours` fills the existing guest agent composer and moves focus
there without sending, saving or ordering. A non-empty request is preserved
unless the visitor explicitly chooses the example instead. Busy/gated sessions
are not overwritten. The visitor edits and sends through the existing Eve flow,
then uses Sprint 4 registration. Only shopping intentions, not cached prices or
canonical IDs, enter the editable prompt. No household text is placed in URLs;
`/#sample-shop` is the public shareable anchor. Existing catalogue and SEO routes
remain unchanged.

Aggregate `homepage_example_viewed`, `homepage_example_selected`,
`homepage_example_started` and `homepage_example_result` events distinguish actual
visibility, handoff, explicit submission and a new structured result. They use the
existing analytics session so registration can be joined to the same journey;
they contain no request text, quantities, household values or prices. Existing
server-confirmed registration events remain the conversion source of truth.
Release tests, preview interaction and READY production checks are recorded on
this work's PR. No traffic or conversion uplift is claimed. External promotion,
outreach and advertising are not launched by this homepage implementation.

Local validation passes 331 tests across 50 files, TypeScript, changed-file lint
and diff checks. Eight new regressions cover cents/quantities, one-store coverage
selection, partial/no-data states, freshness/pack/identity exclusions, intent-only
handoff and existing-draft/busy/gated protection.

The initial READY preview confirmed actual retailer prices and preserved a typed
request through the keep/replace choice. Its mushrooms had no current offer at
the selected retailer, so the authored example was changed to the already-priced
broccoli identity; this changes the example list only, not catalogue mappings or
the missing-price safeguards. Multiline example requests suppress the existing
predictive-search suggestions to keep the editable request clear.

PR #236 merged as `67ea37b5`; production `dpl_CAqVZi1uE3Cd9UdHNDfBPrrTZDkr`
reached READY with both public aliases. The public example showed a complete
€36.02 SuperValu basket and an editable, non-submitting handoff. Preview changes
to an €80 budget and three milk units survived into the native card and save
invitation. All four example funnel stages were observed. No email/account or
promotion was created. A separate existing-agent issue remains: generated prose
called the €35.21 selected mixed-store subtotal a SuperValu total, while the
validated card correctly showed the €38.27 complete SuperValu basket. The
homepage's deterministic one-store calculation was not affected.

## 76. Image-free homepage example visual refinement — 27 September 2026

Paul approved restoring visual polish without relying on product photography.
Baseline main and READY production were `67ea37b5`; a read-only database check
returned 2,459 trusted offers. This is a presentation-only follow-up to sprint 5,
not a replacement shopping flow or a claim about improved conversion.

The existing example uses a compact editorial split: household introduction and
the editable-shop action on the left, a cream receipt with a pale-green total
on the right. On narrow screens the introduction, receipt and action stack in
that order. Bundled decorative line icons provide visual anchors without remote
images, missing-image placeholders or invented product photography. Clearer type
hierarchy, quieter borders, consistent spacing, tabular prices, visible keyboard
focus, adequate touch targets and reduced-motion support preserve usability.

The authored basket, trusted reader, freshness/identity checks, totals, disclosure,
event names and existing-draft/busy/gated handoff protection are unchanged. Actual
retailer names, individual checked dates, missing prices and total exclusions
remain visible. No schema, mappings, retailer work, agent narrative, registration
or email changes are included. Tests, preview checks and final production evidence
are recorded on the release PR; the separate agent-prose issue above remains open.

Local validation passes all 331 tests across 50 files, TypeScript, changed-file
lint and whitespace checks. No dependencies or remote image hosts were added.

## 77. Guest living receipt alongside the homepage agent — 27 September 2026

Paul approved adapting the signed-in right-hand basket for the pre-login shop
experience, keeping the polished `#sample-shop` example as marketing proof.
Baseline main and READY production were `8c1d80b3`; a read-only Supabase check
returned 2,383 trusted offers. No retailer refresh, schema or email change is
required.

The guest homepage opens a receipt when a shopping conversation starts. Desktop
places it beside the agent; smaller screens use an expandable summary immediately
above the composer and a compact save action. The shared receipt surface preserves
the signed-in visual language, while its data comes directly from completed,
validated `present_household_shop` results in the existing Eve conversation.
It never calls the private weekly-plan endpoint. Partial/invalid tool results
cannot replace the last completed proposal. Chat retains concise proposal markers
instead of repeating full shop cards. Product-only queries keep the existing flow.

The receipt uses server-calculated line totals, selected subtotal and one-store
coverage. No priced lines means no numeric total; incomplete shops cannot claim
to be within budget. Mixed-store prices are explicitly identified, and incomplete
retailer baskets have no complete total. Household details and assumptions remain
inspectable. A deterministic revision summary describes additions, removals and
updates without claiming savings from changing coverage.

The homepage guest UX permits one revision after the first completed proposal,
including when one initial clarification was needed, with a hard maximum of three
user messages. Without a proposal the existing two-message bound remains; watches
and other persistent requests still lead to sign-in. Authenticated tools retain
their server access controls. This UX limit is not a security or rate-limit claim.
The existing email continuation carries the same Eve events and latest proposal
through verification, then revalidates prices and saves using the existing path.
No new account or email is needed for testing; isolated route tests cover that
handover. Existing registration analytics remain in use.

A preview-only `/preview/guest-shop` viewport harness embeds the real homepage at
390 × 844 for mobile checks. It returns not-found in production, uses no synthetic
auth or shopping state and is marked noindex. Local validation passes 339 tests
across 51 files. Release CI, real preview interaction, responsive inspection and
production evidence will be recorded on the PR before this release is complete.


The first READY preview (`ba0e6eb1`, PR #238) completed a real three-turn guest
journey: clarification, a seven-line top-up shop with one unpriced product, then
an explicit revision changing milk quantity and removing that product. The
receipt retained the €12.64 incomplete proposal during revision, then showed the
€14.89 selected total and “1 removed · 1 updated”. The mixed-retailer label and
missing-price warning were correct. The existing model prose still occasionally
attributes the selected subtotal to one retailer or calls an incomplete proposal
within budget; deterministic receipt truth does not fix that separate agent
narrative issue recorded in §75.

The 390px preview confirmed a compact summary above the composer and expandable
product details. Follow-up polish makes mobile product and save disclosures
mutually exclusive, uses plain missing-price wording, and suppresses an early
registration prompt while the initial proposal is still processing. A further
isolated regression confirms the latest revision, quantities and budget survive
email continuation. No live verification email or test account was created.

## 78. Guest ideas: optional first-answer saving, registration gate retained

The first product-use/meal-ideas answer had no structured shop, correctly, but
HomePlanner automatically opened the full registration form after any first
useful answer. That made exploration feel interrupted before the shopper chose
an idea. The user requested a quieter first-answer experience while explicitly
retaining the registration gateway.

First non-shop answers now show a small optional “Save these ideas — free
account” action (or “Save this answer” for other intents). Opening it reveals
the existing email continuation form; closing it preserves the mounted form.
Meal copy describes saving ideas rather than claiming a meal plan already
exists. The collapsed action does not count as a full signup-form impression.
Completed structured shops keep the existing receipt and save invitation.

Exploratory meal guidance now offers a contextual next step: choose an idea,
give the number of people, and optionally name ingredients already owned. It
does not create a basket from ideas alone. Acceptance prepares a structured
proposed shop through present_household_shop, excluding stated owned ingredients
and making reasonable assumptions. Short follow-ups use conversation context;
natural “make with”, “ways to use” and snack queries select meal guidance.

The guest journey limits are unchanged: two user turns without a completed
proposal; one revision after a completed proposal with at most three user turns;
persistent monitoring still leads to registration immediately. Composer/send
guards, server authentication, verification and continuation persistence remain
unchanged. Added regressions cover ideas without a shop reaching the gate,
ideas becoming a shop followed by one revision and the gate, and natural meal
idea routing. Local tests pass 344 assertions across 51 files. Preview, CI and
production evidence will be recorded on the release PR.

The READY PR #239 preview at d8c01e8159a8e32ff496d6bb4d71902b5fe09365
returned Philadelphia ideas with only the optional save action. Opening and
closing that action revealed the existing email form without submitting it.
Choosing spinach/mushroom pasta for two produced a three-line priced proposal
at €3.89, excluding the cheese, garlic, oil and pepper already owned. One
revision doubled the pasta, updated the total to €5.64 and disabled further
guest input while preserving the registration form. The first mobile ideas
response at 390px also retained an enabled composer and collapsed save action.
Local build passes using system TLS certificates for Google Fonts; CI passed.

## 79. Mobile navigation overlays the page and exposes category links

While §78 was in preview, the user reported that the mobile menu pushed the
page down and asked for category headings instead of a generic browse option.
AppShell's menu was an in-flow header block. It is now a native modal dialog
anchored to the right, with a dimmed backdrop, independent category scrolling,
body scroll lock and a fixed sign-in/register action. Native modal behaviour
keeps keyboard focus inside the menu and restores it on close; Escape, close
button, backdrop and destination selection dismiss the panel. It also closes
when navigating or resizing to the desktop breakpoint.

The menu leads with “Your agent” and lists the existing CATALOGUE_CATEGORIES
names in two columns, linking to their existing canonical /shop/{slug} routes.
“View all categories” remains available. No product counts, new catalogue
routes, catalogue data changes or registration exemptions are introduced.
Desktop navigation and the signed-in bottom navigation remain in place.
Responsive preview and final production evidence are tracked on PR #239.

## 80. Remove the example section's self-link

The user flagged “Link to this example” in the homepage “See the result”
section as random. It linked back to the section already being viewed and
competed with the meaningful “Make this shop yours” action. Remove that visible
self-link and its unused import. Keep the sample-shop anchor for existing
inbound links, the example content, prefill behaviour and registration flow.
This is a presentation-only cleanup; release verification is recorded on its PR.

## 81. Homepage starter and deal-chip audit (27 September 2026)

The user asked whether the homepage starter prompts are dynamic/useful and why
the Instant Coffee banner never changes. Inspection of production at main
b15b9942b0f61757b201be1508515657a9e69ffa confirms the following findings.

Market starters use fixed templates filled from latest_prices, with deterministic
ten-minute rotation among up to twelve top-ranked candidates. They are shared
guest suggestions, not AI-written or household-personalised recommendations.
Meal/household candidates rank by percentage saving; comparisons rank by raw
price spread under the same canonical name, without pack/unit normalisation.
The starter analytics record prompt_source=starter but no individual starter
identity, so these events cannot attribute registration to a particular prompt.

The separate LiveDealChip is not hardcoded. Its API selects the twenty largest
absolute savings, omits category from the response, then the client filters by
grocery keywords and picks up to five for five-second rotation. The actual
/api/promotions response had twenty rows but only one surviving grocery deal:
Instant Coffee 100g at Dunnes, €6 versus €9.80 (39% rounded saving). Therefore
its rotation is disabled by the one-item pool. The underlying retailer product
is L'OR Classique Instant Coffee 100g; the canonical label drops its brand.

The cited haddock starter is not a like-for-like comparison: Dunnes Stores
Breaded Irish Haddock Fillets 250g at €4 and SuperValu Loose Haddock Fillets
(1 kg) at €21.99 share the canonical name Haddock Fillets. Do not promote the
raw spread as evidence of better value. No product mapping was changed in this
audit; any mapping repair needs the established identity validation workflow.

The cited Philadelphia offer (€1.32 versus €2.65), Colgate offer (€4 versus €8)
and coffee offer were last observed on 24 September. “Today” and “this week”
are fixed wording, not derived from check dates or confirmed promotion periods.
The shop starter also exposes an offer count despite the user's preference to
avoid catalogue/coverage counts. Recommended next work: prioritise useful shop
outcomes, validate comparison eligibility, use honest freshness copy, remove
the redundant deal chip/count emphasis, and measure individual starter outcomes.
These are findings and recommendations only; this audit changes no live UI/data.

## 82. Homepage starter usefulness and attribution (27 September 2026)

User approved the §81 recommendations. The first starter now prepares a household
shop after asking for household/budget/existing-stock context. Meal and household
starters rotate within their own eligible categories, interleaving categories so
one heavily discounted category does not fill the candidate pool. They use actual
retailer names, preserving brand/pack details, and show observed check dates rather
than fixed “today/this week”. Meal prompts offer a contextual next step to build a
shop; household offers ask about value without assuming bulk buying is useful.
Preview exposed Club Lemon cans categorised under Fruit, so meal candidates also
require a recognisable ingredient in the actual retailer name and exclude drinks
and confectionery. Duplicate retailer products do not consume extra rotation slots.
Exploratory meal prompt wording is checked against the guest journey classifier so
it does not open an empty receipt before the visitor asks for a shop.
The fourth slot only promotes a product comparison when actual retailer names
(including brand/variant) and explicit pack evidence agree under the same canonical
ID. Loose/variable-weight products, missing evidence and conflicting packs/brands
fall back to a useful comparison capability prompt. This is deliberately stricter
than trusting the canonical mapping alone. No mapping or retailer feed changed.
The offer-count starter and separate LiveDealChip banner are removed. The remaining
promotions endpoint is unchanged. Stable fallback prompts share one client-safe
module, and price-check detail wraps rather than truncating on small screens.

Analytics add starter_prompt_viewed (half of the individual button visible, once
per starter/version/browser session), starter_prompt_selected (accepted tap), and
guest_shop_prepared (first newly completed validated guest shop in the session).
Starter ID, kind, position and version accompany starter events and agent_started;
deployment hostname lets the report exclude all preview/QA events from production.
no shopper prompt/email is added to these events. Existing session_id propagation
through the signed verification token already joins the normal email-verification
flow to server-recorded signup_completed, including opening that link on another
device. Authentication, signup limits and continuation payloads are unchanged.
The regression checks assert this correlation without real emails/accounts.

The read-only report docs/analytics/homepage-starters.sql gives per-starter visible
sessions, first selections, prepared shops and verified registrations with a
seven-day outcome window. This is observational first-selection attribution, not
proof of a conversion lift. Analytics blocking/storage loss and resending a link
from a different browser can cause gaps; existing-account sign-ins are excluded.
Wait for real cohorts to mature before judging winners. Template version is 2.

Validation/release evidence is recorded in PR #241. A merged PR is not itself a
production verification; the final deployed commit and live checks must be noted
in that PR before reporting the release complete.

Local verification for this implementation: all 359 tests across 51 files pass,
including the initial 17 starter-selection/identity cases, analytics de-duplication and the
isolated email continuation flow. The production build passes with normal TLS
certificate verification enabled. Lint has no errors (22 existing warnings;
changed files have none). The read-only report executes successfully against the
current schema and initially returns no v2 rows, as expected before release.

Three additional ingredient-filter cases pass (20 starter tests, 362 total after
the added cases). Preview desktop and 390px mobile checks show dated dynamic
starters with no separate deal banner. A household starter gathered context,
produced a receipt with explicit missing prices, and completed its permitted
revision to a fully priced €6.89 draft. The composer then gated registration.
The final selection logic's mobile tuna starter produced useful meal ideas,
an enabled follow-up composer and the quiet optional save link without an empty
receipt. Internal events recorded individual impressions/selections and the
prepared shop; the report's production-host filter excludes this QA traffic.

## Tesco structured direct collection — 29 September 2026

The historical 24–48-hour Tesco wait is an application quarantine policy, not a
measured retailer block lifetime. The legacy RPC defaults to 48 hours and clamps
at a 24-hour minimum. A later success on ordinary Vercel egress would not prove
same-IP recovery. Keep stop-on-challenge and do not treat cooldown expiry as proof
that transport is healthy.

A bounded product/listing collector now reads Tesco's Irish structured Apollo
page data and exact listing references. It separates regular prices from
conditional promotions, performs strict canonical identity checks, records
private request evidence, paginates selection inputs, and allows successful
products to become eligible for renewal after four days. It uses one deployment
path gate for the full run, stops on 401/403/challenge or 429, honors Retry-After,
and avoids repeated page requests for 24 hours. Existing seven-day freshness and
mapping-repair rules are unchanged. No recurring schedule is introduced.

See `docs/tesco-direct-collection.md` for the owner-issue probe/collection commands,
evidence schema, limitations and rollout gates. Local validation passes: 376 tests, including 14 collection tests, TypeScript,
lint (existing warnings only), and replay of the public product/listing fixtures.
PR #242 passed required CI and Vercel Preview, merged, and reached READY in
production. The deployed bounded probe returned an access denial on its first
request and stopped before listing collection; it wrote no prices. Persistent
quarantine and private result recording worked. Direct production transport is
therefore still blocked. Waiting longer than the earlier proposed cooldown did
not establish accepted access on the deployment path; ordinary Vercel egress
does not establish same-IP continuity. Retain the 48-hour policy and require
accepted retailer access before scaling. Do not shorten the timer as a presumed
transport fix. The implementation is deployed; coverage recovery is not proven.
Production audit rows and request results belong in private evidence storage,
not this repository.

### Supervised workspace recovery (partial run checkpoint)

Following explicit user approval, a separately supervised workspace collection
is refreshing existing mappings through the same structured parser, identity
checks and idempotent price finalizer. Vercel's quarantine is unchanged. The
workspace evidence gate is disabled for automated selection and is not a pool
failover identity. No paid provider, cookies, challenge solver or IP rotation is
used. Each page is checkpointed privately before continuing; a denial/rate limit
or other fetch failure stops the run.

The first accepted write was verified through `latest_prices`. Listing breadth
had low trusted yield. Exact pages with fully specified canonical identities are
now prioritised; generic canonical descriptions frequently fail strict pack-size
checks. The earlier 500/1,000 planning estimates are not established forecasts.
The standalone `scripts/tesco-workspace-page.mjs` emits one parsed page and its
identity decisions without holding database credentials. The supervising client
persists private evidence and calls the existing finalizer only for accepted,
still-resolved, unchanged canonical/SKU mappings. This is a supervised recovery,
not a recurring production transport.

The supervised pass completed 118 successful page requests before a brand-search
URL returned HTTP 404. The current conservative supervisor stops on any HTTP
error, so this triggered a 15-minute application pause, not the 48-hour
access-denial quarantine. No 401/403/429 was observed. The Vercel pause is unchanged.
Accepted prices were committed and verified incrementally. Private page evidence,
price receipts and the resumable queue are persisted in the manual scrape run.
The run is explicitly partial/degraded, not a completed full-catalogue scrape.
Future work should distinguish a confirmed no-result search from an access denial
without weakening challenge/429 handling or silently clearing an active gate.

Brand-specific listings with a requested count of 100 returned larger structured
result sets and materially improved yield. Pagination must preserve the actual
returned page size; do not change count mid-pagination and skip offsets. Stored
metadata-only candidate checks overestimated exact live matches, especially where
canonicals omit pack sizes. Do not extrapolate the initial 20-page sample into a
promised 500/1,000 fresh trusted products. Remaining mapping repairs require
separate identity evidence; no canonical mappings were changed during this run.

The user subsequently authorised continuation after the workspace pause had
expired. The saved brand-listing queue and its returned pagination were completed,
followed by the remaining stale, unseen candidates with explicit canonical sizes
or pack counts that passed the stored-identity precheck. The resumed requests
returned HTTP 200 without access denials or rate limits; accepted writes were
verified through `latest_prices`. Previously completed requests were not repeated.
The narrower overlapping Ballymaloe Foods query was covered by the broader
Ballymaloe search. Generic/underspecified residuals remain a mapping/product-policy
workload, not evidence that Tesco lacks those products. The selected collection
phase is complete; this is not a claim of full-catalogue coverage, a new production
transport, or achievement of the earlier speculative coverage targets.

### Tesco expansion and exact mapping repair — 29 September 2026

The user authorised a broader pass over previously unvisited resolved SKUs,
without rejecting requests solely because stored identity metadata is weak.
The first tranche stopped on an out-of-scope permanent redirect. This was a
resource-level event, not a new access denial; the existing application pause
was retained until its expiry. The production Vercel gate remains untouched.

Offline review of saved retailer evidence identified a small cohort of unique,
branded replacement SKUs with equal explicit pack size and variant. These were
applied transactionally after rechecking live canonical names, old mappings,
retailer evidence and destination-SKU collisions. Immutable private audit rows
retain the prior mapping, replacement product and source page. Cached prices
retain their original observation timestamps. Shared canonical definitions and
general identity thresholds were not changed. Broader classifier suggestions
included unsuitable variants and composite products and were not auto-applied.

The supervised helper now distinguishes missing resources from transport stops:
404/410 without Retry-After, and permanent redirects to the exact public Irish
homepage, can be recorded and skipped. Out-of-scope redirects are never followed.
Unknown redirects, challenges, 401/403, 429, Retry-After, parse and network errors
retain the conservative stop policy. Targeted tests cover missing pages that
actually contain access challenges and ensure redirect targets are not fetched.
This helper change does not enable an automatic production transport or clear
an active cooldown. Private run/evidence records remain the source of operational
counts and the resumable queue; successful page retrieval is not trusted coverage.

The subsequent supervised requests encountered a permanent redirect from a
retired product URL to the Irish steamed-vegetables/rice/pasta category. That
Irish browse-category shape is now also skippable without following it, limited
to permanent redirects, clean lowercase category path segments, no query/hash,
no authentication/security markers and no Retry-After. Other redirects remain
unknown and still stop. No workspace access
denial or rate limit was recorded. Application pauses already set by the older
handler are not shortened. CI passed all tests and the behavioural gate; its
first build failed in unchanged Google-font handling and a single retry passed.

Further private duplicate-SKU review showed that wrong or underspecified peers
were preventing otherwise exact products from refreshing. Reviewed stale peers
were quarantined with URL/SKU/GTIN cleared and `url_status=failed`; prior values,
canonical identity and the retailer evidence remain in immutable audit snapshots.
Different flavour/pack/product conflicts are labelled material mismatches;
underspecified or unproven identities are labelled insufficient evidence, not
retailer absence. No fresh peer was removed. Exact remaining mappings were
replayed with original evidence timestamps and the unchanged identity predicate.
Two previously conflicting groups also became unique after the earlier remaps.
Shared canonical definitions and synonym/duplicate matching rules are unchanged.

### Tesco transport diagnosis and evidence preservation — 8 October 2026

Repeated supervised network failures hit the local collector deadline. The old
catch handler erased HTTP status, Retry-After and exception/phase information,
including when a denial response had already arrived but its body failed. This
prevents retrospective attribution to Tesco versus network/workspace transport.
The workspace uses its existing managed proxy; no alternate route was tested.
Latency variance supports transient delay as a hypothesis, not a proven origin.

A narrow reviewed correction retains allowlisted transport diagnostics in private
page detail and preserves known 401/403/429 classifications on body failure.
Tests cover local deadlines before headers and during body reads, header/status
preservation, redirects, error sanitisation, existing challenge/Retry-After rules
and no extra requests. Deadline, pacing, terminal network-error policy, lease,
checkpoints, finalizer, identity matching and production mappings are unchanged.
See docs/tesco-direct-collection.md for the conservative conditional retry proposal;
no retry or scheduler is implemented or authorised by this code change.

The bounded live test ran the existing collector after cooldown expiry and stopped
on an exact-measure validation rejection after HTTP success. No new trusted price
was inserted. Deferred timeout products remain untested. Private run
tesco_workspace_transport_test6_20261008 contains the evidence. This small result
cannot validate a larger batch or unattended execution. Main and production were
unchanged at inspection; the correction remains a PR requiring review/deployment
approval. Operational counts and product evidence remain outside the repository.

### Supervised Tesco renewal implementation — 9 October 2026

The transport diagnostic correction above is now on main (#249). A separate
implementation from documentation-only #250 adds an operator-only Node renewal
entry point; see `docs/tesco-supervised-renewal.md`. It explicitly selects
still-fresh, proven observations at four days old, oldest first, separately from
expansion. Live parser/identity checks and the existing append-only finaliser
remain authoritative. No database migration, mapping change, scheduler or
production routing change is included.

The persistent SQL bridge uses the authenticated Supabase connector, the existing
disabled workspace gate, owner-guarded leases and atomic page/receipt/observation
commits. Unknown attempts remain held for reconciliation without automatic
retry; committed pages are skipped on an eligible interrupted-run resume.
Cooldowns precede checkpoints, and a stale owner cannot clear its successor.
Automated isolated PostgreSQL tests execute the existing finaliser, including
idempotency, rollback, old-price preservation and access-stop cases. Dedicated
runner TypeScript validation is included in CI. The production read-only dry run
selected no due products on 9 October; no Tesco request or production write was
made for this implementation check. Operational counts remain private.

First renewal is due 12 October 2026 at 11:28 Irish time, before the corresponding
15 October expiry. PR #251 was reviewed and merged on 9 October at
`69797402833097d3c7982db331a8828b6612c70d`, with an identical tree to CI #897
(406 tests, including 25 renewal tests). Main's ruleset required the passing
validate check and squash merge, with no approving-review requirement or bypass.
Production deployment `dpl_7zsS3B2AmJcZkDPW57SEcSbRBf3s` reached READY. The merged
CLI's read-only production dry run selected no due products and made no writes.

The first supervised batch is capped at 25 due products; 12 October at 11:40
Irish time is the recommended initial window, subject to live preflight. Front-
load renewal as the cohort becomes due that day, finish late carry-over early
on 13 October and retain 14 October for safe recovery. A 48-hour quarantine or
unresolved identity failure can still prevent complete coverage preservation.
Do not retry held requests or expand the catalogue during renewal protection.
The detailed procedure is in `docs/tesco-supervised-renewal.md`; exact coverage,
workload and unresolved-request evidence remain private.

The smallest proposed Work-independent follow-up is inspection of the existing
EC2/systemd host, a separately approved one-product connectivity test and a
thin PostgreSQL adapter around this runner. Current host access/credentials and
Tesco reachability are unverified; the legacy shell's Tesco branch uses a
different scraper. No AWS canary, new infrastructure, egress change, scheduler
or live renewal was executed. Work access does not establish Vercel/AWS access.

## Read-only Tesco catalogue discovery (implementation review)

A separate offline discovery CLI now indexes structured Tesco listing/product
snapshots across the complete missing-price catalogue, with exact SKU/URL evidence,
independent GTIN checks, conservative identity/peer checks, duplicate ownership,
request/rejection holds and incremental fingerprints. It invokes the existing
identity validator without changing collection or renewal. Stored evidence never
receives a live-verified URL label. See `docs/tesco-offline-discovery.md`.

Full-catalogue evaluation exposes incomplete canonical brand/pack information,
shared or conflicting historical SKUs and absent independent peer GTIN evidence
as constraints on new exact identities. Private reports retain actual yields and
operational evidence. A ready queue is not manufactured to meet coverage targets.
No production mappings, observations, timestamps, leases or schedules were changed.

### Discovery review: compound quantity guard

Pre-merge review reproduced a false exact discovery result when an extra explicit
measure was appended to a title and structured quantity was absent. Discovery
now holds compound-measure canonical, retailer and peer titles for review rather
than comparing only the first amount. Negative controls cover extra same-unit and
mixed-unit amounts. The discovery version changes to invalidate previous cached
decisions. Production matching/collection code is unchanged.
