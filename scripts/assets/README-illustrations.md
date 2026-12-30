# Product illustrations: storage and regeneration

## Where things live
| What | Where | In Git |
|---|---|---|
| Original masters (1254x1254 RGBA PNG, owner artwork) | `~/Library/CloudStorage/Dropbox/supermarket-ie-asset-library/product-illustrations/masters/` (backed up by Dropbox) | No |
| Master checksums | `SHA256SUMS` beside the masters, and `sha256` per entry in `src/lib/illustrations/manifest.json` | Manifest: yes |
| Manifest (scope, synonyms, include/exclude rules, categories) | `src/lib/illustrations/manifest.json` | Yes |
| WebP derivatives (96-960 px) | `public/illustrations/products/<id>-<width>.webp` | Yes |
| Last build report (sizes, quality per width) | `scripts/assets/illustration-derivatives-report.json` | Yes |

No Git LFS is used. Never edit, redraw or regenerate the artwork itself.

## Regenerate derivatives
```sh
SMIE_ASSET_LIBRARY="$HOME/Library/CloudStorage/Dropbox/supermarket-ie-asset-library/product-illustrations" \
  node scripts/assets/build-illustration-derivatives.mjs
```
The script stops if any master is missing, lacks transparency or does not match its manifest sha256. Processing is
limited to trimming fully transparent margin, re-padding to a square with a 6% transparent margin, resizing and
WebP encoding (alpha preserved). The 480 px catalogue image targets 60KB: quality starts at 86 and steps down to
no lower than 74; if the target still cannot be met, the full-quality encode is kept and the report marks it.

## Add or change an illustration
1. Put the new master in the library, add its line to `SHA256SUMS` (`shasum -a 256 <file>`).
2. Add a manifest entry: `id`, `master`, `sha256`, `label`, `alt`, `approvedScope`, `categories`, `synonyms`,
   `include`, `includeAll`, `exclude`. Keep scope as approved by the owner.
3. Rebuild derivatives, run `npx vitest run src/lib/__tests__/illustration-match.test.ts`, review
   `/preview/ui/illustrations`.

## Coverage report
```sh
npx tsx scripts/assets/illustration-coverage.ts --file products.json --out coverage.md   # exported products
npx tsx scripts/assets/illustration-coverage.ts --live --out coverage.md                 # read-only PostgREST GETs
```
