// Homepage review harness for the UI v1 preview (local servers from start-prod-mode-servers.sh; port 3403 = on).
//   node scripts/ui-v1/homepage-review.mjs <out-dir>
// Takes first-viewport and full-page screenshots at 390, 768, 1024, 1280 and 1440, and checks: the headline wraps to
// two lines, suggestion chips stay on one line, no horizontal overflow, the sticky header stays pinned while really
// scrolling, and department text never touches department artwork (pixel test on each banner's alpha channel).
import { chromium } from '../../node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2]; mkdirSync(OUT, { recursive: true });
const URL = process.env.HOME_URL ?? 'http://localhost:3403/';
const SIZES = [[390, 844], [768, 1024], [1024, 768], [1280, 800], [1440, 900]];
const results = []; const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); };
const b = await chromium.launch({ channel: 'chrome' });
const dismissCookies = p => p.evaluate(() => { for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if (cs.position === 'fixed' && /cookies/i.test(el.textContent || '') && el.getBoundingClientRect().height < 160) el.remove(); } });
for (const [w, h] of SIZES) {
  const mobile = w < 768;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(URL, { waitUntil: 'networkidle' }); await dismissCookies(p); await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}/first-viewport-${w}.png` });
  // Layout metrics
  const m = await p.evaluate(() => {
    const lh = el => parseFloat(getComputedStyle(el).lineHeight);
    const h1 = document.querySelector('h1'); const chips = [...document.querySelectorAll('#grocery-agent [data-starter-id]')];
    const btn = [...document.querySelectorAll('#grocery-agent button[type=submit]')][0];
    const cards = [...document.querySelectorAll('[data-banner]')].map(c => c.getBoundingClientRect());
    return { h1Lines: Math.round(h1.getBoundingClientRect().height / lh(h1)), chipHeights: chips.map(c => Math.round(c.getBoundingClientRect().height)),
      chipCount: chips.length, button: btn?.innerText.trim(), buttonBg: btn && getComputedStyle(btn).backgroundColor,
      deptTop: Math.round(cards[0]?.top ?? -1), deptBottom: Math.round(cards[0]?.bottom ?? -1), pageHeight: document.documentElement.scrollHeight,
      overflow: document.documentElement.scrollWidth > innerWidth, pills: document.querySelectorAll('ul[aria-label="All departments"]').length,
      stripVisible: !!document.querySelector('nav[aria-label="All departments"]') && getComputedStyle(document.querySelector('nav[aria-label="All departments"]')).display !== 'none',
      headerNav: !!document.querySelector('nav[aria-label="Departments"]') && getComputedStyle(document.querySelector('nav[aria-label="Departments"]')).display !== 'none' };
  });
  console.log(w, JSON.stringify(m));
  check(`${w}: headline is two lines`, m.h1Lines === 2, `${m.h1Lines}`);
  check(`${w}: three chips, each on one line`, m.chipCount === 3 && m.chipHeights.every(x => x <= 48), m.chipHeights.join(','));
  check(`${w}: "Build my list" button present`, /Build my list/.test(m.button ?? ''), m.buttonBg);
  check(`${w}: no horizontal overflow`, !m.overflow);
  check(`${w}: all departments reachable (header row on tablet/desktop, swipe strip on phones)`, m.headerNav || m.stripVisible);
  check(`${w}: redundant desktop pills removed`, m.pills === 0);
  if (w === 1440) check(`${w}: department artwork starts inside the first viewport`, m.deptTop > 0 && m.deptTop < h - 40, `cards top ${m.deptTop} of ${h}`);
  // Real scrolling: header stays pinned at the top.
  await p.mouse.move(w / 2, h / 2);
  let pinned = true; const tops = [];
  for (const dy of [400, 600, 900, 1200, -800]) { await p.mouse.wheel(0, dy); await p.waitForTimeout(250);
    const t = await p.evaluate(() => { const r = document.querySelector('header').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), scrollY]; });
    tops.push(`${t[2]}:${t[0]}`); if (t[0] !== 0) pinned = false; }
  check(`${w}: sticky header stays at top while scrolling`, pinned, tops.join(' '));
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
  // Department collision test on pixels.
  const hit = await p.evaluate(async () => {
    const out = [];
    for (const card of document.querySelectorAll('[data-banner]')) {
      const img = card.querySelector('img'); const title = card.querySelector('[data-banner-title] > span');
      await (img.decode?.().catch(() => {}));
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data;
      const box = img.getBoundingClientRect(); // includes the 1.15 scale
      const frame = img.parentElement.getBoundingClientRect(); // the scaled artwork is clipped to its frame
      // Artwork bounds after the transform must sit inside the frame (nothing cropped).
      let minX = c.width, maxX = 0, minY = c.height, maxY = 0;
      for (let yy = 0; yy < c.height; yy += 2) for (let xx = 0; xx < c.width; xx += 2) if (px[(yy * c.width + xx) * 4 + 3] > 24) { minX = Math.min(minX, xx); maxX = Math.max(maxX, xx); minY = Math.min(minY, yy); maxY = Math.max(maxY, yy); }
      const L = box.left + minX / c.width * box.width, R = box.left + maxX / c.width * box.width, T = box.top + minY / c.height * box.height, B = box.top + maxY / c.height * box.height;
      const cropped = L < frame.left - 0.5 || R > frame.right + 0.5 || T < frame.top - 0.5 || B > frame.bottom + 0.5;
      const range = document.createRange(); range.selectNodeContents(title);
      let collide = false;
      for (const r of range.getClientRects()) {
        const pad = 4;
        for (let y = r.top - pad; y <= r.bottom + pad; y += 2) for (let x = r.left - pad; x <= r.right + pad; x += 2) {
          const u = (x - box.left) / box.width, v = (y - box.top) / box.height; if (u < 0 || u > 1 || v < 0 || v > 1 || x < frame.left || x > frame.right || y < frame.top || y > frame.bottom) continue;
          const a = px[(Math.floor(v * c.height) * c.width + Math.floor(u * c.width)) * 4 + 3]; if (a > 24) { collide = true; }
        }
      }
      const tr = title.getBoundingClientRect();
      out.push({ id: card.getAttribute('data-banner'), collide, cropped, fontPx: Math.round(parseFloat(getComputedStyle(title).fontSize)), mode: tr.bottom > frame.top + 1 ? 'overlay' : 'above',
        scale: +(box.width / frame.width).toFixed(3) });
    }
    return out;
  });
  console.log('  banners', JSON.stringify(hit));
  check(`${w}: department text clear of artwork (pixel test)`, hit.every(x => !x.collide), hit.filter(x => x.collide).map(x => x.id).join(','));
  check(`${w}: no illustration cropped by its frame`, hit.every(x => !x.cropped), hit.filter(x => x.cropped).map(x => x.id).join(','));
  check(`${w}: artwork drawn 15% larger`, hit.every(x => Math.abs(x.scale - 1.15) < 0.01), hit.map(x => x.scale).join(','));
  check(`${w}: no page errors`, errs.length === 0, errs.slice(0, 1).join());
  // Full page: pin sticky/fixed chrome so it does not float over content.
  await p.evaluate(() => { for (const el of document.querySelectorAll('body *')) { const pos = getComputedStyle(el).position; if (pos === 'sticky') el.style.position = 'relative'; if (pos === 'fixed' && el.tagName === 'NAV') { el.style.position = 'relative'; document.body.appendChild(el); } } });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 50)); } scrollTo(0, 0); });
  await p.waitForLoadState('networkidle'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/full-page-${w}.png`, fullPage: true });
  await ctx.close();
}
await b.close();
console.log(`${results.filter(Boolean).length}/${results.length} checks passed`);
