#!/usr/bin/env tsx
/**
 * Illustration coverage report. Read-only: it never writes to any database.
 *
 *   tsx scripts/assets/illustration-coverage.ts --file products.json [--lists list_items.json] [--out report.md]
 *       [--members members.md] [--top 30]
 *   tsx scripts/assets/illustration-coverage.ts --live [--lists list_items.json] [--out report.md]
 *
 * --file     JSON array of { id, canonical_name, category, image_url } (a PostgREST export of `products`).
 * --live     GETs that projection from PostgREST using SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and
 *            SUPABASE_SERVICE_ROLE_KEY. Only GET requests are issued.
 * --lists    JSON array of { canonical_name, quantity } shopping-list lines, used as the shopping-frequency signal.
 * --members  writes every product assigned to each candidate, for false-positive review.
 *
 * "Verified photography" counts only images registered as verified in src/lib/ui-v1/image-assets.ts. Retailer
 * image_url values are unverified and never counted. Candidate categories come from illustration-candidates.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { matchIllustration } from '../../src/lib/illustrations/match';
import { PRODUCT_ASSETS } from '../../src/lib/ui-v1/image-assets';
import { CANDIDATES, candidateFor, type Candidate } from './illustration-candidates';

type Row = { id: string; canonical_name: string; category: string | null; image_url: string | null };
type ListLine = { canonical_name: string; quantity?: number | null };
const args = process.argv.slice(2);
const opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };

async function loadProducts(): Promise<{ rows: Row[]; source: string }> {
  const file = opt('--file');
  if (file) return { rows: JSON.parse(readFileSync(file, 'utf8')), source: file };
  if (!args.includes('--live')) throw new Error('pass --file <json> or --live');
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for --live');
  const rows: Row[] = [];
  for (let offset = 0; ; offset += 1000) {
    const res = await fetch(`${url}/rest/v1/products?select=id,canonical_name,category,image_url&order=id&offset=${offset}&limit=1000`,
      { method: 'GET', headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) throw new Error(`products read failed: HTTP ${res.status}`);
    const page = (await res.json()) as Row[]; rows.push(...page);
    if (page.length < 1000) break;
  }
  return { rows, source: `live products table (${new Date().toISOString()})` };
}

type Assignment = { kind: 'verified' } | { kind: 'illustration'; id: string } | { kind: 'candidate'; c: Candidate } | { kind: 'unclassified' };
function assign(name: string, category: string | null, productId?: string): Assignment {
  if (productId && PRODUCT_ASSETS[productId]?.kind === 'verified') return { kind: 'verified' };
  const m = matchIllustration(name, category);
  if (m.status === 'matched') return { kind: 'illustration', id: m.entry.id };
  const c = candidateFor(name, category);
  return c ? { kind: 'candidate', c } : { kind: 'unclassified' };
}

async function main() {
  const { rows, source } = await loadProducts();
  const listsFile = opt('--lists');
  const lines: ListLine[] = listsFile ? JSON.parse(readFileSync(listsFile, 'utf8')) : [];
  const top = Number(opt('--top') ?? 30);
  const byName = new Map(rows.map(r => [r.canonical_name, r]));

  // Catalogue breadth.
  let verified = 0, covered = 0, ambiguous = 0, unverifiedUrl = 0, unclassified = 0;
  const perIllustration: Record<string, number> = {};
  const perCandidate = new Map<string, { c: Candidate; products: string[]; listLines: number }>();
  const slot = (c: Candidate) => perCandidate.get(c.id) ?? perCandidate.set(c.id, { c, products: [], listLines: 0 }).get(c.id)!;
  for (const r of rows) {
    if (r.image_url) unverifiedUrl++;
    if (matchIllustration(r.canonical_name, r.category).status === 'ambiguous') ambiguous++;
    const a = assign(r.canonical_name, r.category, r.id);
    if (a.kind === 'verified') verified++;
    else if (a.kind === 'illustration') { covered++; perIllustration[a.id] = (perIllustration[a.id] ?? 0) + 1; }
    else if (a.kind === 'candidate') slot(a.c).products.push(`${r.canonical_name} [${r.category ?? 'no category'}]`);
    else unclassified++;
  }
  // Shopping-list frequency: each list line is classified with its catalogue category when the name is known.
  let listCovered = 0, listUnclassified = 0; let listMatchedToCatalogue = 0;
  const listIllustration: Record<string, number> = {}; const unclassifiedNames: Record<string, number> = {};
  for (const l of lines) {
    const known = byName.get(l.canonical_name); if (known) listMatchedToCatalogue++;
    const a = assign(l.canonical_name, known?.category ?? null, known?.id);
    if (a.kind === 'illustration' || a.kind === 'verified') { listCovered++; if (a.kind === 'illustration') listIllustration[a.id] = (listIllustration[a.id] ?? 0) + 1; }
    else if (a.kind === 'candidate') slot(a.c).listLines++;
    else { listUnclassified++; unclassifiedNames[l.canonical_name] = (unclassifiedNames[l.canonical_name] ?? 0) + 1; }
  }

  const N = rows.length, L = lines.length;
  const pct = (n: number, d: number) => `${((100 * n) / Math.max(1, d)).toFixed(1)}%`;
  const all = [...perCandidate.values()];
  const breadth = [...all].sort((a, b) => b.products.length - a.products.length || b.listLines - a.listLines).slice(0, top);
  const frequency = [...all].filter(s => s.listLines > 0).sort((a, b) => b.listLines - a.listLines || b.products.length - a.products.length).slice(0, top);
  const staples = CANDIDATES.filter(c => c.staple).map(c => perCandidate.get(c.id) ?? { c, products: [], listLines: 0 })
    .sort((a, b) => (L ? b.listLines - a.listLines : 0) || b.products.length - a.products.length);

  let cumP = covered, cumL = listCovered;
  const md: string[] = [
    '# Illustration coverage report', '', `Source: ${source}. Read-only.${L ? ` Shopping-frequency signal: ${L} shopping-list lines from ${listsFile} (${listMatchedToCatalogue} matched to a catalogue product by name; the rest were classified by name alone).` : ''}`, '',
    '| Measure | Products | Share |', '|---|---:|---:|',
    `| Catalogue products assessed | ${N} | 100% |`,
    `| With verified photography | ${verified} | ${pct(verified, N)} |`,
    `| Covered by the 12 illustrations | ${covered} | ${pct(covered, N)} |`,
    `| Requiring a neutral fallback | ${N - verified - covered} | ${pct(N - verified - covered, N)} |`,
    `| (of which uncertain: fits two illustrations) | ${ambiguous} | ${pct(ambiguous, N)} |`,
    `| (of which no candidate category fits cleanly) | ${unclassified} | ${pct(unclassified, N)} |`, '',
    ...(L ? [`Shopping-list lines covered by the 12 illustrations: ${listCovered} of ${L} (${pct(listCovered, L)}).`, ''] : []),
    `Retailer image URLs present on ${unverifiedUrl} products are unverified and are not displayed or counted as photography.`, '',
    '## Coverage by existing illustration', '', `| Illustration | Products |${L ? ' List lines |' : ''}`, `|---|---:|${L ? '---:|' : ''}`,
    ...Object.entries(perIllustration).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |${L ? ` ${listIllustration[k] ?? 0} |` : ''}`), '',
    `## A. Top ${top} categories by catalogue breadth`, '',
    'Each row adds one visually consistent illustration. Products were assigned only when the catalogue category fits and no exclusion applies.', '',
    `| # | Category | Group | Products | Adds | Cumulative |${L ? ' List lines |' : ''}`, `|---:|---|---|---:|---:|---:|${L ? '---:|' : ''}`,
    ...breadth.map((s, i) => { cumP += s.products.length; return `| ${i + 1} | ${s.c.label}${s.c.staple ? ' ★' : ''} | ${s.c.group} | ${s.products.length} | +${pct(s.products.length, N)} | ${pct(cumP, N)} |${L ? ` ${s.listLines} |` : ''}`; }), '',
    `Starting point: ${pct(covered, N)}. ★ = everyday staple.`, '',
  ];
  if (L) md.push(
    `## B. Top ${top} categories by shopping-list frequency`, '',
    'Share of shopping-list lines that would show artwork. This reflects what customers (and the shopping agent) put on lists, so meal-plan ingredients are well represented.', '',
    '| # | Category | Group | List lines | Adds | Cumulative | Products |', '|---:|---|---|---:|---:|---:|---:|',
    ...frequency.map((s, i) => { cumL += s.listLines; return `| ${i + 1} | ${s.c.label}${s.c.staple ? ' ★' : ''} | ${s.c.group} | ${s.listLines} | +${pct(s.listLines, L)} | ${pct(cumL, L)} | ${s.products.length} |`; }), '',
    `Starting point: ${pct(listCovered, L)} of list lines. Unclassified list lines: ${listUnclassified}.`, '');
  md.push(
    '## C. Everyday staples: priority ranking', '',
    L ? 'Editorial staples list, ranked by shopping-list lines (then catalogue products).' : 'Editorial staples list, ranked by catalogue products (no shopping-list data supplied).', '',
    `| Priority | Staple | ${L ? 'List lines | ' : ''}Products |`, `|---:|---|${L ? '---:|' : ''}---:|`,
    ...staples.map((s, i) => `| ${i + 1} | ${s.c.label} | ${L ? `${s.listLines} | ` : ''}${s.products.length} |`), '',
    'Already covered by the 12 illustrations: milk, white sliced bread, butter, cheddar, white rice, carrots, toilet tissue, washing-up liquid, toothpaste, chicken soup, toilet cleaner and personal wipes.', '');
  if (L) md.push('## Most frequent unclassified list lines', '', ...Object.entries(unclassifiedNames).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => `- ${k} (${v})`), '');
  const out = opt('--out'); if (out) writeFileSync(out, md.join('\n')); else console.log(md.join('\n'));
  const members = opt('--members');
  if (members) writeFileSync(members, [...all].sort((a, b) => a.c.group.localeCompare(b.c.group) || a.c.label.localeCompare(b.c.label))
    .map(s => `## ${s.c.group} / ${s.c.label} (${s.products.length})\n${s.products.sort().map(p => `- ${p}`).join('\n')}\n`).join('\n'));
}
main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
