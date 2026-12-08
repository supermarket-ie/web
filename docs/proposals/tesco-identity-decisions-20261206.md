# Tesco identity decisions needed (6 December 2026)

Two blocks on verified three-store growth come from identity safeguards. Changing either is an owner decision, so
neither has been applied. Evidence is from production on 6 Dec 2026.

## 1. Own-label Tesco offers on branded records

**Finding.** A Tesco own-label SKU sits on a record whose Dunnes and SuperValu offers are a branded product.
Examples: "Tesco Smoked Paprika 48g" on a record whose Dunnes and SuperValu offers are Schwartz Smoked Paprika 40g.
The identity gate correctly holds these forever. Two existing policies then block the repair:

- `detach_tesco_offer` (tesco-detach-v1) refuses own-label offers (90 held on 6 Dec).
- `onboard_barcode_tesco_offer` refuses a target record that already has a Tesco offer.

So the wrong offer can't move and the right SKU can't join. In the 94 held first-price candidates, 4 have the
branded product's Tesco SKU in the catalogue and unowned in production (Schwartz Smoked Paprika 40g 268589451,
Lakeshore Toasted Sesame Oil 250ml 308855726, Oxo Beef Stock 12 Pack 71g 254881051, Schwartz Mild Chilli Powder 38g
257505263). 90 own-label offers are held from detach across the catalogue.

**Proposal.** Allow `detach_tesco_offer` to move an own-label Tesco offer onto its own new record (named from its own
retained Tesco page) only when its record's Dunnes and SuperValu offers state the same branded product as each other
(strict comparison: brand, pack total, symmetric variant words) and the offer has no positive pair decision. Nothing
is deleted; prices, receipts and evidence stay with the offer. The record then becomes an onboarding target for the
branded SKU through the unchanged `onboard_barcode_tesco_offer`.

## 2. First-price peer check versus active barcode pairs

**Finding.** 29 distinct first-price candidates are held because a peer "is a different product". All 29 have fresh
Dunnes and SuperValu prices. In 26 of 29 the Tesco offer already has an ACTIVE machine-approved exact pair
(`barcode-exact-v1` / `barcode-review-ai-v1`); 18 have active pairs with both retailers. The peer check fails on title
form, not product:

| Cause | Cases | Example |
|---|---:|---|
| SuperValu `N Pack (M g)` read as total M | 14 | Batchelors Baked Beans 4 X 420G vs SuperValu "4 Pack (420 g)" |
| Accents removed by `normalized()` and company brand forms | 11 | "Niño" becomes "ni o"; Saclà; Ballymaloe Foods; Carroll's of Tullamore |
| Word order or abbreviation | 4 | "Milk Jumbo Choc Chips" vs "Jumbo Milk Chocolate Chips" |

The SuperValu pack format is ambiguous in general (Yakult 8 Pack (65 ml) is per unit; Weetabix 24 Pack (430 g) is
the total), so a title rule alone must not resolve it.

**Proposal (flag, default off).**
1. Strip diacritics in `normalized()` (NFKD, remove combining marks). Accents never distinguish grocery products.
2. In `firstPricePeerReasons`, accept a peer whose only failures are pack-format or brand-form reasons
   (`peer_pack_conflict`, `peer_pack_missing`, `peer_brand_conflict`, `peer_title_unsupported`) when that peer has an
   ACTIVE strong (`barcode-exact-v1`) exact pair with this Tesco offer. The pair status already requires an unchanged
   SKU and identity, evidence from the last 14 days and the retailer's own search resolving the same GTIN. Variant and
   formulation conflicts stay held. Review-tier (`barcode-review-ai-v1`) pairs do not qualify.

The deterministic gate, AI verdict and single-use approval remain required for every first price.

## 3. Machine approvals refused on brand spelling

**Finding.** The 6 Dec machine-matching run approved 20 pairs in the app and the database refused all 20 with
`manufacturer brand contradiction or missing` (`20261126090000_barcode_review_acceptances.sql`: the two stamped
identity brands must be equal or one must be the other followed by a space). All 20 are the same product, matched by
barcode:

| Tesco | SuperValu / Dunnes |
|---|---|
| Colman's Bread Sauce Mix 40G [COLMANS] | Colmans Bread Sauce Mix (40 g) [Colman's] |
| Sharwoods Sweet And Sour Cooking Sauce 425G [SHARWOODS] | Sharwood's Sweet & Sour Cooking Sauce (425 g) [Sharwood's] |
| Rowntrees Jelly Tots 42G [ROWNTREES] | Rowntree's Jelly Tots (42 g) [Rowntree's] |
| Abra Kebabra Incredibly Magic Sauce 270ml [ABRA KEBABRA] | Abrakebabra Incredibly Magic Sauce (270 ml) [Abrakebabra] |
| Nescafe Azera Americano 90g [NESCAFE] | Nescafé Azera Americano (90 g) [Azera] |

Others: Colman's Tartare, Mint, Horseradish and English Mustard; Sarson's Malt and Distilled Malt Vinegar; Goodall's
Vanilla Pods and Essence; McColgan's Chicken & Ham Pie; Jacob's Corn Cakes and Coconut Creams (2); Deep RiverRock
1.5L; Nolan's Salmon Sensation (no brand field); Dunnes–SuperValu Nescafé Azera.

**Cause.** The app's brand normalisation turns an apostrophe into a space ("colman s") while the other retailer's
field has none ("colmans"); spacing ("abra kebabra") and sub-brand fields (Azera) differ the same way.

**Proposal.** Compare brands with apostrophes, spaces and diacritics removed. This must be done once in both the app
projection and the database comparison, with a migration test proving that no existing active approval changes status
(the stored approved identities are compared against every future capture by the sticky `identity_changed` rule).
Sub-brand fields (Azera vs Nescafé) stay refused.
