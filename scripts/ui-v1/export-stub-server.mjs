// Local-only PostgREST stand-in serving the 16 Nov 2026 read-only export, for production-route testing without
// production access. Prices are re-based so the newest observation is 6 hours old (ages preserved).
import http from 'node:http';
import { readFileSync } from 'node:fs';
const R = process.env.HOME + '/smie-private/dunnes-supervalu-assessment-20261116/raw/';
const products = JSON.parse(readFileSync(R + 'raw-products.json', 'utf8')).sort((a, b) => a.id.localeCompare(b.id));
const sp = JSON.parse(readFileSync(R + 'raw-store_products.json', 'utf8'));
const lp = JSON.parse(readFileSync(R + 'raw-latest_prices.json', 'utf8'));
const pById = new Map(products.map(p => [p.id, p])), spById = new Map(sp.map(s => [s.id, s]));
const newest = Math.max(...lp.map(r => Date.parse(r.observed_at)));
const baseRows = lp.flatMap(l => { const s = spById.get(l.store_product_id); const p = s && pById.get(s.product_id); if (!p) return [];
  return [{ store_product_id: s.id, canonical_product_id: p.id, canonical_name: p.canonical_name, category: p.category, store: l.store, price: Number(l.price), was_price: null, on_promotion: false,
    store_product_name: s.store_product_name ?? p.canonical_name, store_sku: s.store_sku, store_url: s.store_url ?? null, observed_at: l.observed_at, source: l.source ?? 'export', relationship_type: 'exact', freshness_state: 'fresh' }]; })
  .sort((a, b) => a.canonical_product_id.localeCompare(b.canonical_product_id) || a.store.localeCompare(b.store) || a.store_product_id.localeCompare(b.store_product_id));
// STUB_SCENARIO=live-28dec layers the 28 Dec 2026 live-shaped SuperValu data used for PR #476 onto the export: the
// carrots and toilet tissue prices of that day, and a second catalogue record ("Kilmeaden Mature ...") holding the
// SuperValu Kilmeaden Fully Mature cheddar SKU. Test data only; the homepage computes its figures from it.
const SCENARIO = process.env.STUB_SCENARIO ?? 'export';
const LIVE_28DEC_PRICES = { 'b31f7611-3d30-4945-ae00-c3ba4011b2e5': 0.49, 'de5f4721-eefe-4c5c-bcc6-20ea63f22972': 3.95 };
if (SCENARIO === 'live-28dec') for (const r of baseRows) if (r.store === 'supervalu' && LIVE_28DEC_PRICES[r.canonical_product_id] !== undefined) r.price = LIVE_28DEC_PRICES[r.canonical_product_id];
const SHARED_SKU_HOLDER = { id: 'scenario-kilmeaden-mature', product_id: 'scenario-kilmeaden-mature-product', store: 'supervalu', store_sku: '1004237001',
  store_product_name: 'Kilmeaden Mature White Block Cheddar Cheese 200g', store_url: null, products: { canonical_name: 'Kilmeaden Mature White Block Cheddar Cheese 200g' } };
let mode = 'ok'; const stats = { products: 0, latest_prices: 0, store_products: 0, other: 0 };
const inList = v => new Set((v?.match(/^in\.\((.*)\)$/)?.[1] ?? '').split(',').map(s => s.replace(/"/g, '')).filter(Boolean));
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (url.pathname.startsWith('/__mode/')) { mode = url.pathname.split('/')[2]; return send(200, { mode }); }
  if (url.pathname === '/__stats') return send(200, { mode, ...stats });
  const off = Number(url.searchParams.get('offset') ?? 0), lim = Number(url.searchParams.get('limit') ?? 1000);
  if (url.pathname === '/rest/v1/products') { stats.products++; if (mode === 'fail') return send(503, { message: 'upstream unavailable' });
    return send(200, products.slice(off, off + lim).map(p => ({ id: p.id, canonical_name: p.canonical_name, category: p.category, description: p.description, image_url: p.image_url, brand: p.brand, created_at: '2026-01-01T00:00:00Z' }))); }
  if (url.pathname === '/rest/v1/latest_prices') { stats.latest_prices++; if (mode === 'fail' || mode === 'prices-fail') return send(503, { message: 'upstream unavailable' });
    const shift = Date.now() - 6 * 3600_000 - newest;
    let rows = baseRows.map(r => ({ ...r, observed_at: new Date(Date.parse(r.observed_at) + shift).toISOString() }));
    const ids = url.searchParams.get('canonical_product_id'); if (ids) { const set = inList(ids); rows = rows.filter(r => set.has(r.canonical_product_id)); }
    return send(200, rows.slice(off, off + lim)); }
  if (url.pathname === '/rest/v1/store_products') { stats.store_products++;
    let rows = sp; const sku = url.searchParams.get('store_sku'); if (sku) { const set = inList(sku); rows = rows.filter(r => set.has(r.store_sku)); }
    const pid = url.searchParams.get('product_id'); if (pid) rows = rows.filter(r => `eq.${r.product_id}` === pid);
    const out = rows.slice(0, 1000).map(r => ({ ...r, products: { canonical_name: pById.get(r.product_id)?.canonical_name ?? null } }));
    if (SCENARIO === 'live-28dec' && sku && inList(sku).has(SHARED_SKU_HOLDER.store_sku)) out.push(SHARED_SKU_HOLDER);
    return send(200, out); }
  stats.other++;
  return send(200, url.pathname.startsWith('/rest/') ? [] : {});
}).listen(Number(process.env.STUB_PORT ?? 54322), () => console.log("full stub on " + (process.env.STUB_PORT ?? 54322), products.length, 'products', baseRows.length, 'price rows'));
