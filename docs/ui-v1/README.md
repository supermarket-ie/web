# Consumer UI v1 preview (UI-01, UI-02)

Isolated preview of the consumer redesign. Production is unchanged: every route under `/preview/ui` returns 404
unless `SMIE_UI_PREVIEW=1` **and** `APP_ENV` is `development` or `preview`. The component showcase
(`/preview/ui/components`) also answers only requests addressed to localhost. All preview pages are `noindex`.

## Run locally
```
npm run build   # with the usual CI placeholder environment
SMIE_UI_PREVIEW=1 APP_ENV=development npm start
```
Open http://localhost:3000/preview/ui. `SMIE_UI_PREVIEW_DATA=live` switches the catalogue and example from the
committed sample snapshot to the existing live services (read-only).

| URL | Screen |
|---|---|
| `/preview/ui?example=A|B|C|D|live` | Homepage with example basket fixtures A-D or the PR #475 live snapshot |
| `/preview/ui/browse` (`?q=`, `?department=`, `?retailer=`, `?sort=`, `?max=`) | Catalogue and search |
| `/preview/ui/browse?images=none|half|all|fail|slow` | Image availability modes |
| `/preview/ui/browse/<slug>` | Product detail |
| `/preview/ui/components` | Component showcase (local only) |
| `/preview/ui/illustrations` | Illustration review: all 12 in cards, photo mix, missing images, long names, sizes, match decisions |

## Data
* Catalogue: the existing `buildProductCatalogue` over a committed read-only sample of 85 products / 236 trusted
  offers (26 Dec 2026). Observation times are stored as ages and re-based on request time, so freshness rules apply.
* Example basket: fixture A runs the PR #475 builder; B-D mirror PR #476 output and are checked by
  `validateBasketView`. These are controlled fixtures, not production presentation values.
* Product photographs: none. Existing `image_url` values have no verified provenance or licence and are not shown.
  `?images=` uses first-party fixture images to test the hierarchy.

## Brand assets
The official logo set (owner handoff, 29 Dec 2026) lives unchanged in `public/brand/smie-*.svg`, imported with
`node scripts/brand/import-official-logo.mjs`, which checks each file's sha256 and extracts the path data verbatim into
`src/components/ui-v1/brand/official-logo.json` for `BrandLogo` (pixel-identical to the files). Colours: forest
#003B10, lime #72D000, mint #E0FFD9. Use primary on light, reversed on forest, mono for single colour, the basket
alone where space is tight; keep the aspect ratio and a quarter of the basket height clear on each side. Inter
(SIL OFL 1.1) is self-hosted by next/font for preview routes only.

## Visual asset families
`src/lib/visual-assets/index.ts` holds the slots: department banners (full-colour, 3:2), outline icons (green outline
SVGs for compact rows, keyed by manifest illustration id) and, via the illustration manifest and `PRODUCT_ASSETS`,
catalogue illustrations and verified photography. Empty slots fall back without layout change.

## Product illustrations
12 approved representative illustrations, selected by `src/lib/illustrations/match.ts` from
`src/lib/illustrations/manifest.json` and shown by the shared `ProductImage` with an "Illustration" label. Order:
verified photograph, then illustration, then neutral category symbol. Presentation only: never used for identity,
comparison, pack size or substitution (a test enforces the import boundary). Masters are outside the repository;
see `scripts/assets/README-illustrations.md`. Review page: `/preview/ui/illustrations`.
