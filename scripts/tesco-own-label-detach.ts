// Own-label Tesco detach runner (policy tesco-detach-own-label-v1, migration 20261212100000). Dry run unless APPLY=1.
// Input: the held-identity classification (scripts/tesco-held-classify.ts output). For each `tesco_association` case, loads
// the offer's OWN latest retained Tesco provider item, plans (src/lib/tesco-own-label-detach.ts) and calls
// detach_tesco_own_label_offer, which re-checks everything. Every decision is logged.
// Usage: SB_URL=.. SB_KEY=.. tsx scripts/tesco-own-label-detach.ts <classified.json> [APPLY=1]
import { readFileSync } from 'node:fs';
import { OWN_LABEL_DETACH_POLICY_VERSION, planOwnLabelDetach } from '../src/lib/tesco-own-label-detach';
const APPLY = process.env.APPLY === '1';
const H = { apikey: process.env.SB_KEY!, Authorization: `Bearer ${process.env.SB_KEY}`, 'Content-Type': 'application/json' };
type Row = { sku: string; mapping_id: string; category: string; proposedCanonical: string | null; detail?: string };
const log = (o: Record<string, unknown>) => console.log(JSON.stringify(o));
async function main() {
  const rows = (JSON.parse(readFileSync(process.argv[2], 'utf8')) as Row[]).filter(r => r.category === 'tesco_association' && r.mapping_id);
  const tally: Record<string, number> = {}; const bump = (k: string) => { tally[k] = (tally[k] ?? 0) + 1; };
  let done = 0;
  for (const r of rows) {
    const q = `tesco_apify_provider_evidence?select=id,captured_at,name:raw_item->>name,brand_name:raw_item->>brand_name,gtin:raw_item->>gtin,`
      + `department:raw_item->>department,aisle:raw_item->>aisle&store_product_id=eq.${r.mapping_id}&sku=eq.${r.sku}&order=captured_at.desc&limit=1`;
    const res = await fetch(`${process.env.SB_URL}/rest/v1/${q}`, { headers: H });
    const [ev] = await res.json() as Array<Record<string, string>>;
    const plan = planOwnLabelDetach({ classification: { category: r.category as never, proposedCanonical: r.proposedCanonical }, raw: ev ?? null });
    if (ev && Date.parse(ev.captured_at) < Date.now() - 30 * 864e5) plan.reasons.push('evidence_too_old');
    if (plan.reasons.length) { bump(`held:${plan.reasons[0].split(':')[0]}`); log({ event: 'held', offer: r.mapping_id, sku: r.sku, reasons: plan.reasons }); continue; }
    bump('planned');
    log({ event: 'planned', offer: r.mapping_id, sku: r.sku, tesco: ev.name, peers_state: r.proposedCanonical, category: plan.category });
    if (!APPLY) continue;
    const rpc = await fetch(`${process.env.SB_URL}/rest/v1/rpc/detach_tesco_own_label_offer`, { method: 'POST', headers: H, body: JSON.stringify({
      p_policy_version: OWN_LABEL_DETACH_POLICY_VERSION, p_tesco_offer: r.mapping_id, p_evidence_id: ev.id, p_category: plan.category,
      p_checks: { classification: r.category, peers_state: r.proposedCanonical, detail: r.detail ?? null },
      p_reason: `Policy ${OWN_LABEL_DETACH_POLICY_VERSION}: own-label "${ev.name}" is not the branded product the Dunnes and SuperValu offers state (${r.proposedCanonical}).` }) });
    if (!rpc.ok) { bump('db_refused'); log({ event: 'refused', offer: r.mapping_id, message: (await rpc.text()).slice(0, 200) }); continue; }
    done++;
  }
  log({ event: 'summary', apply: APPLY, policy: OWN_LABEL_DETACH_POLICY_VERSION, cases: rows.length, detached: done, tally });
}
main().catch(e => { console.error(e); process.exit(1); });
