// Production-mode checks for the consumer UI v1 rollout (local servers: 3401 off, 3402 internal, 3403 on; full stub).
import { chromium } from '../../node_modules/playwright/index.mjs';
import jwt from '../../node_modules/jsonwebtoken/index.js';
const SECRET = 'local-test-magic-link-secret-0123456789';
const STAFF = '3f1c2b9a-1111-4222-8333-944455556666';
const results = []; const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); };
const b = await chromium.launch({ channel: 'chrome' });
const errorsOf = p => { const errs = []; p.on('pageerror', e => errs.push(String(e))); return errs; };

// 1. On mode, anonymous desktop: new interface, production chrome, agent, live example, no preview/fixture text.
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = errorsOf(p);
  await p.goto('http://localhost:3403/', { waitUntil: 'networkidle' });
  const html = await p.content();
  check('on: homepage serves the new interface', html.includes('data-ui="v1"'));
  check('on: existing AppShell header and footer are not rendered on new pages', !html.includes('sticky top-0 z-40 w-full border-b') && !html.includes('your household shopping agent for Ireland') && (await p.locator('header').count()) >= 1);
  check('on: agent (HomePlanner) is embedded in the hero', (await p.locator('#grocery-agent').count()) === 1 && (await p.locator('#grocery-agent textarea, #grocery-agent input[type="text"]').count()) >= 1);
  check('on: live example panel renders with a reconciled subtotal', (await p.getByTestId('example-subtotal').count()) === 1);
  check('on: no preview, fixture or sample wording', !/Design preview|Fixture [A-D]|Sample prices|sample data|demonstration/i.test(await p.locator('body').innerText()));
  check('on: production sign-in link (existing flow)', (await p.locator('a[href="/list/request"]').count()) >= 1);
  check('on: cookie banner component present', /cookie/i.test(html));
  check('on: no page errors on homepage', errs.length === 0, errs.slice(0, 2).join(' | '));
  // Make this shop yours -> existing shop builder with the example products
  await p.getByTestId('make-shop-yours').click();
  await p.waitForURL(/\/compare\/supermarket-prices-ireland/, { timeout: 30000 });
  const draft = await p.evaluate(() => JSON.parse(sessionStorage.getItem('smi_comparison_shop_v1') || 'null'));
  check('on: "Make this shop yours" hands 12 products to the existing shop builder', draft?.items?.length === 12, `items ${draft?.items?.length}`);
  await ctx.close();
}
// 2. Catalogue: pagination, add to shop, review link; product page hand-off.
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = errorsOf(p);
  await p.goto('http://localhost:3403/browse', { waitUntil: 'networkidle' });
  const cards = await p.locator('[data-image-level]').count();
  check('on: /browse shows one page of 48 products with pagination', cards === 48 && (await p.getByTestId('pagination').count()) === 1, `cards ${cards}`);
  await p.locator('button[aria-label^="Add "][aria-label$=" to my shop"]').first().click();
  await p.locator('button[aria-label^="Add "][aria-label$=" to my shop"]').nth(1).click();
  await p.getByTestId('shop-draft-link').first().waitFor({ timeout: 5000 });
  check('on: catalogue add updates "Review my shop (2)"', /\(2\)/.test(await p.getByTestId('shop-draft-link').first().innerText()));
  await p.getByRole('link', { name: 'Next' }).click(); await p.waitForURL(/page=2/);
  check('on: Next goes to page 2 with its canonical', (await p.locator('link[rel="canonical"]').getAttribute('href'))?.endsWith('/browse?page=2'));
  const href = await p.locator('a[href^="/browse/"]').first().getAttribute('href');
  await p.goto('http://localhost:3403' + href, { waitUntil: 'networkidle' });
  check('on: product page is the new interface with Product JSON-LD', (await p.content()).includes('data-ui="v1"') && (await p.locator('script[type="application/ld+json"]').allTextContents()).some(t => t.includes('"Product"')));
  await p.getByTestId('add-to-shop').click(); await p.waitForURL(/\/compare\/supermarket-prices-ireland/, { timeout: 30000 });
  const draft = await p.evaluate(() => JSON.parse(sessionStorage.getItem('smi_comparison_shop_v1') || 'null'));
  check('on: product "Add to my shop" adds to the same draft and opens the shop builder', draft?.items?.length === 3, `items ${draft?.items?.length}`);
  check('on: no page errors on catalogue/product', errs.length === 0, errs.slice(0, 2).join(' | '));
  await ctx.close();
}
// 3. Signed-in visitor: PlanPage instead of marketing; account links.
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const token = jwt.sign({ subscriberId: STAFF, email: 'staff@example.com' }, SECRET, { expiresIn: '1h' });
  await ctx.addCookies([{ name: 'sm_session', value: token, url: 'http://localhost:3403' }]);
  await ctx.addInitScript(() => localStorage.setItem('sm_session', JSON.stringify({ token: '__cookie__', familySize: '2', email: 'staff@example.com', expiresAt: Date.now() + 3600000 })));
  const p = await ctx.newPage(); await p.goto('http://localhost:3403/', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  const marketingHidden = await p.evaluate(() => getComputedStyle(document.getElementById('homepage-marketing')).display === 'none');
  check('on: signed-in visitors get the existing planner command centre, marketing hidden', marketingHidden);
  check('on: signed-in header shows My lists and Sign out', (await p.getByRole('link', { name: 'My lists' }).count()) >= 1 && (await p.getByRole('button', { name: 'Sign out' }).count()) >= 1);
  await ctx.close();
}
// 4. Mobile layout at full catalogue size.
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  for (const u of ['/', '/browse']) { await p.goto('http://localhost:3403' + u, { waitUntil: 'networkidle' });
    check(`on@390: ${u} has no horizontal overflow`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
  await ctx.close();
}
// 5. Internal mode isolation.
{
  const anon = await b.newContext(); const p = await anon.newPage(); await p.goto('http://localhost:3402/', { waitUntil: 'networkidle' });
  check('internal: anonymous visitors keep the existing homepage', !(await p.content()).includes('data-ui="v1"'));
  await anon.close();
  const staff = await b.newContext();
  await staff.addCookies([{ name: 'sm_session', value: jwt.sign({ subscriberId: STAFF }, SECRET, { expiresIn: '1h' }), url: 'http://localhost:3402' }]);
  const s = await staff.newPage(); await s.goto('http://localhost:3402/api/ui-v1/access', { waitUntil: 'networkidle' });
  check('internal: allowlisted staff are redirected home and see the new interface', (await s.content()).includes('data-ui="v1"'));
  await s.goto('http://localhost:3402/api/ui-v1/access?revoke=1', { waitUntil: 'networkidle' });
  check('internal: revoking access returns the existing interface', !(await s.content()).includes('data-ui="v1"'));
  await staff.close();
}
// 6. Off mode: nothing changes.
{
  const ctx = await b.newContext(); const p = await ctx.newPage();
  for (const u of ['/', '/browse']) { await p.goto('http://localhost:3401' + u, { waitUntil: 'networkidle' }); check(`off: ${u} is the existing interface`, !(await p.content()).includes('data-ui="v1"')); }
  const r = await p.goto('http://localhost:3401/v1/browse'); check('off: /v1 is not reachable', r.status() === 404);
  await ctx.close();
}
await b.close();
console.log(`${results.filter(r => r.ok).length}/${results.length} passed`);
