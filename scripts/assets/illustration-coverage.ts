#!/usr/bin/env tsx
/**
 * Illustration coverage report. Read-only: it never writes to any database.
 *
 *   tsx scripts/assets/illustration-coverage.ts --file products.json [--out report.md]
 *   tsx scripts/assets/illustration-coverage.ts --live [--out report.md]
 *
 * --file  a JSON array of { id, canonical_name, category, image_url } (e.g. a PostgREST export of `products`).
 * --live  GETs that projection from PostgREST using SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and
 *         SUPABASE_SERVICE_ROLE_KEY from the environment. Only `select` requests are issued.
 *
 * "Verified photography" counts only images registered as verified in src/lib/ui-v1/image-assets.ts. Retailer
 * image_url values are not authorised or verified and are reported separately, never counted as verified.
 * Shopping frequency: no reliable per-product purchase data is available to this script, so candidate categories
 * are ranked by the number of uncovered catalogue products. Supply --frequency <json> ({ [category]: weight })
 * to rank by frequency instead.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { matchIllustration, normaliseName } from '../../src/lib/illustrations/match';
import { PRODUCT_ASSETS } from '../../src/lib/ui-v1/image-assets';

type Row = { id: string; canonical_name: string; category: string | null; image_url: string | null };
// Candidate next illustrations: [label, include phrases, exclude phrases]. First match wins.
const CANDIDATES: Array<[string, string[], string[]?]> = [
  ['Eggs', ['eggs', 'egg'], ['easter', 'chocolate', 'noodles', 'fried rice', 'mayonnaise', 'pasta']],
  ['Bananas', ['banana', 'bananas'], ['milk', 'bread', 'cake', 'yogurt', 'baby', 'chips', 'pouch']],
  ['Apples', ['apple', 'apples'], ['juice', 'pie', 'tart', 'sauce', 'cider', 'baby', 'pouch', 'crumble', 'hint of', 'water', 'turnovers', 'flavour', 'months']],
  ['Potatoes', ['potatoes', 'potato', 'rooster', 'roosters', 'maris piper'], ['crisps', 'chips', 'wedges', 'waffles', 'sweet', 'salad', 'mash', 'gratin', 'baby food']],
  ['Onions', ['onions', 'onion'], ['crisps', 'rings', 'gravy', 'soup', 'chutney', 'relish', 'cheese', 'spring onion']],
  ['Fresh tomatoes', ['tomatoes', 'tomato'], ['chopped', 'tinned', 'passata', 'puree', 'ketchup', 'sauce', 'soup', 'sun dried', 'paste', 'pizza', 'beans', 'puffs', 'months', 'fillets', 'leek']],
  ['Tinned tomatoes', ['chopped tomatoes', 'plum tomatoes', 'passata']],
  ['Baked beans', ['baked beans', 'beanz']],
  ['Dry pasta', ['pasta', 'penne', 'fusilli', 'spaghetti', 'tagliatelle', 'farfalle', 'macaroni', 'lasagne sheets', 'linguine', 'rigatoni'], ['sauce', 'bake', 'ready', 'salad', 'pot', 'stars with', 'meal', 'pesto']],
  ['Breakfast cereal', ['cornflakes', 'corn flakes', 'weetabix', 'bran flakes', 'cheerios', 'rice krispies', 'shreddies', 'muesli', 'granola', 'cereal', 'special k', 'frosties', 'coco pops'], ['bar', 'bars', 'squares']],
  ['Porridge oats', ['porridge', 'oats', 'oat flakes'], ['milk', 'bar', 'bars', 'biscuits', 'drink']],
  ['Yogurt', ['yogurt', 'yoghurt', 'yogurts', 'fromage frais', 'skyr'], ['coated', 'raisins', 'covered']],
  ['Cream', ['fresh cream', 'double cream', 'whipping cream', 'cream'], ['ice cream', 'cream cheese', 'cream crackers', 'soup', 'yogurt', 'shaving', 'hand', 'face', 'body', 'liqueur', 'sour cream', 'creamery', 'cream of', 'cookies']],
  ['Chicken (raw)', ['chicken fillets', 'chicken breast', 'chicken breasts', 'chicken thighs', 'chicken drumsticks', 'chicken wings', 'whole chicken', 'chicken fillet'], ['soup', 'sandwich', 'goujons', 'nuggets', 'kiev', 'curry', 'dog', 'cat']],
  ['Beef mince', ['beef mince', 'minced beef', 'steak mince', 'mince'], ['pies', 'pie', 'dog', 'cat', 'vegetarian', 'meat free', 'meatless']],
  ['Sausages', ['sausages', 'sausage'], ['rolls', 'roll', 'casserole mix', 'dog', 'cat']],
  ['Rashers and bacon', ['rashers', 'bacon'], ['crisps', 'fries', 'flavour', 'sandwich', 'dog']],
  ['Sliced ham', ['ham'], ['hamburger', 'hamper', 'sandwich', 'pizza', 'dog', 'cat']],
  ['Steak and joints', ['steak', 'striploin', 'sirloin', 'roast beef', 'pork chops', 'lamb chops', 'pork loin', 'leg of lamb'], ['pie', 'dog', 'cat', 'mince', 'sauce', 'tuna', 'salmon']],
  ['Salmon and fish fillets', ['salmon', 'cod', 'haddock', 'hake', 'fish fillets', 'fish fingers', 'prawns'], ['dog', 'cat', 'pate']],
  ['Tinned tuna', ['tuna'], ['dog', 'cat', 'sandwich', 'salad', 'pasta bake']],
  ['Tea', ['tea bags', 'teabags', 'tea'], ['iced', 'tea tree', 'cakes', 'biscuits', 'towel']],
  ['Coffee', ['coffee', 'espresso', 'nescafe'], ['creamer', 'milk', 'cake', 'liqueur', 'protein']],
  ['Fruit juice', ['juice', 'smoothie'], ['carrot juice', 'lemon juice', 'lime juice']],
  ['Bottled water', ['still water', 'sparkling water', 'mineral water', 'spring water', 'water'], ['coconut', 'wipes', 'tonic', 'rose', 'micellar', 'flavoured']],
  ['Soft drinks', ['cola', 'coke', 'lemonade', 'orange drink', 'soft drink', 'fanta', 'sprite', '7up', 'club orange', 'tonic', 'energy drink', 'squash', 'cordial'], ['chocolate', 'sweets', 'butternut']],
  ['Crisps', ['crisps', 'tortilla chips', 'tayto', 'pringles', 'doritos', 'popcorn', 'nachos']],
  ['Chocolate', ['chocolate', 'dairy milk', 'kitkat', 'buttons', 'bar'], ['biscuits', 'milk drink', 'cereal', 'chips', 'cake', 'rice cakes', 'spread', 'pudding', 'dessert', 'yogurt']],
  ['Biscuits', ['biscuits', 'biscuit', 'digestives', 'cookies', 'crackers', 'rich tea', 'shortbread', 'cream crackers', 'rice cakes'], ['dog', 'cat', 'baby']],
  ['Cakes and desserts', ['cake', 'cakes', 'muffins', 'dessert', 'pudding', 'trifle', 'cheesecake', 'brownies', 'tart', 'pie'], ['rice cakes', 'fish cakes', 'potato cakes', 'pork pie', 'chicken pie']],
  ['Ice cream', ['ice cream', 'ice lollies', 'lollies', 'gelato', 'sorbet']],
  ['Frozen vegetables and chips', ['frozen peas', 'garden peas', 'chips', 'oven chips', 'wedges', 'potato waffles', 'mixed vegetables', 'sweetcorn'], ['crisps', 'tortilla', 'chocolate']],
  ['Pizza and ready meals', ['pizza', 'ready meal', 'lasagne', 'curry', 'shepherds pie', 'cottage pie', 'kiev', 'goujons', 'nuggets'], ['dog', 'cat', 'sauce', 'paste']],
  ['Spreads and margarine', ['spreadable', 'spread', 'margarine', 'low low', 'flora', 'dairygold'], ['chocolate', 'cheese', 'sandwich']],
  ['Grated and sliced cheese', ['grated', 'cheese slices', 'sliced cheese', 'slices', 'mozzarella', 'cheese'], ['crisps', 'crackers', 'sauce', 'cake', 'pizza', 'cream cheese', 'snack', 'bagels', 'scones']],
  ['Brown and seeded bread', ['brown bread', 'wholemeal', 'wholegrain', 'seeded', 'multiseed', 'soda bread', 'sourdough', 'brown sliced', 'brown pan', 'pan', 'loaf', 'bread'], ['flour', 'mix', 'crumbs', 'garlic', 'pizza', 'cake', 'fruit loaf', 'oatcakes', 'free from', 'frozen']],
  ['Rolls, wraps and bagels', ['rolls', 'wraps', 'bagels', 'baps', 'pitta', 'naan', 'croissants', 'brioche', 'tortilla wraps'], ['sausage', 'spring', 'toilet', 'kitchen', 'cinnamon swirl']],
  ['Plant milks', ['oat milk', 'almond milk', 'soya milk', 'soy milk', 'coconut milk', 'rice milk', 'oat drink', 'almond drink', 'soya drink']],
  ['Cooking oil', ['olive oil', 'sunflower oil', 'rapeseed oil', 'vegetable oil', 'cooking oil', 'oil'], ['baby oil', 'hair', 'body', 'tuna', 'sardines', 'in oil']],
  ['Sugar, flour and baking', ['sugar', 'flour', 'baking powder', 'bread soda', 'icing', 'yeast', 'cocoa'], ['free', 'snap', 'puffs', 'coated', 'reduced sugar', 'no added sugar', 'sugar free']],
  ['Sauces and condiments', ['ketchup', 'mayonnaise', 'mayo', 'mustard', 'sauce', 'relish', 'chutney', 'dressing', 'vinegar', 'pesto', 'gravy'], ['pasta', 'pizza']],
  ['Soup (other)', ['soup'], ['chicken']],
  ['Stock cubes', ['stock cubes', 'stock pot', 'stock', 'bouillon', 'oxo']],
  ['Jam, honey and nut butters', ['jam', 'marmalade', 'honey', 'peanut butter', 'nutella', 'chocolate spread', 'almond butter', 'curd']],
  ['Herbs, spices and seasoning', ['seasoning', 'spice', 'pepper', 'salt', 'paprika', 'cumin', 'herbs', 'oregano', 'curry powder', 'chilli powder'], ['crisps', 'peppers', 'sauce']],
  ['Fresh salad and greens', ['lettuce', 'salad', 'spinach', 'rocket', 'cucumber', 'celery', 'kale', 'leaves'], ['dressing', 'cream', 'potato salad', 'coleslaw', 'pasta salad']],
  ['Broccoli, cabbage and greens', ['broccoli', 'cabbage', 'cauliflower', 'sprouts', 'leeks', 'courgette', 'green beans', 'asparagus']],
  ['Peppers, mushrooms and other veg', ['peppers', 'pepper', 'mushrooms', 'mushroom', 'avocado', 'sweet potato', 'parsnip', 'parsnips', 'turnip', 'garlic', 'ginger', 'chilli', 'aubergine', 'beetroot', 'sweetcorn'], ['sauce', 'soup', 'crisps']],
  ['Citrus fruit', ['oranges', 'orange', 'lemons', 'lemon', 'limes', 'lime', 'easy peelers', 'clementines', 'mandarins'], ['juice', 'drink', 'squash', 'curd', 'cake', 'washing', 'fragrance', 'scent', 'fresh', 'disinfectant', 'marmalade', 'cleaner', 'washing up']],
  ['Berries and grapes', ['grapes', 'strawberries', 'blueberries', 'raspberries', 'berries', 'cherries'], ['yogurt', 'jam', 'juice', 'drink', 'cereal', 'flavour']],
  ['Other fresh fruit', ['pears', 'pear', 'melon', 'pineapple', 'mango', 'kiwi', 'plums', 'peaches', 'nectarines', 'fruit'], ['juice', 'yogurt', 'jam', 'baby', 'pouch', 'loaf', 'cake', 'flavour', 'drink', 'shoot', 'chews', 'hint of', 'water', 'scones', 'bars', 'cereal']],
  ['Kitchen roll', ['kitchen roll', 'kitchen towel', 'paper towel']],
  ['Laundry detergent', ['laundry', 'washing powder', 'washing liquid', 'washing gel', 'pods', 'capsules', 'bio', 'non bio', 'persil', 'ariel', 'daz'], ['dishwasher']],
  ['Fabric conditioner', ['fabric conditioner', 'fabric softener', 'comfort', 'lenor', 'scent booster']],
  ['Dishwasher tablets', ['dishwasher']],
  ['Bin bags and foil', ['bin bags', 'bin liners', 'refuse sacks', 'foil', 'cling film', 'freezer bags', 'sandwich bags', 'baking paper']],
  ['Bleach and surface cleaners', ['bleach', 'surface', 'cleaner', 'spray', 'disinfectant', 'cleanser', 'polish', 'limescale', 'multi purpose'], ['toilet']],
  ['Shampoo and conditioner', ['shampoo', 'conditioner'], ['fabric']],
  ['Shower gel and soap', ['shower gel', 'body wash', 'soap', 'hand wash', 'handwash', 'bath'], ['dish']],
  ['Deodorant', ['deodorant', 'antiperspirant', 'body spray']],
  ['Toothbrushes and mouthwash', ['toothbrush', 'toothbrushes', 'mouthwash', 'floss']],
  ['Nappies', ['nappies', 'nappy', 'pants', 'pull ups']],
  ['Baby food', ['pouch', 'baby rice', 'baby food', 'months', 'infant', 'follow on', 'toddler', 'growing up milk'], ['wipes', 'nappies']],
  ['Dog food', ['dog'], []],
  ['Cat food', ['cat', 'kitten', 'cats'], ['catering']],
  ['Beer, wine and cider', ['beer', 'lager', 'stout', 'wine', 'cider', 'ale']],
  ['Feminine care and razors', ['sanitary', 'tampons', 'pads', 'liners', 'razor', 'razors', 'shaving']],
];
// Everyday staples: an editorial list (not derived from purchase data). It combines the homepage example basket
// (milk, carrots, rice, washing-up liquid, toothpaste, toilet tissue, butter, cheddar, Weetabix, onions, broccoli,
// chopped tomatoes) with common weekly-shop basics. Each maps to an illustration id (already covered) or a
// candidate category above.
const STAPLES: Array<[string, { illustration?: string; candidate?: string }]> = [
  ['Milk', { illustration: 'milk' }], ['Sliced white bread', { illustration: 'sliced-bread' }], ['Butter', { illustration: 'butter' }],
  ['Cheddar', { illustration: 'cheddar-cheese' }], ['Rice', { illustration: 'rice' }], ['Carrots', { illustration: 'carrots' }],
  ['Toilet tissue', { illustration: 'toilet-tissue' }], ['Washing-up liquid', { illustration: 'washing-up-liquid' }], ['Toothpaste', { illustration: 'toothpaste' }],
  ['Eggs', { candidate: 'Eggs' }], ['Bananas', { candidate: 'Bananas' }], ['Apples', { candidate: 'Apples' }], ['Potatoes', { candidate: 'Potatoes' }],
  ['Onions', { candidate: 'Onions' }], ['Fresh tomatoes', { candidate: 'Fresh tomatoes' }], ['Broccoli, cabbage and greens', { candidate: 'Broccoli, cabbage and greens' }],
  ['Chicken (raw)', { candidate: 'Chicken (raw)' }], ['Beef mince', { candidate: 'Beef mince' }], ['Rashers and bacon', { candidate: 'Rashers and bacon' }],
  ['Sausages', { candidate: 'Sausages' }], ['Sliced ham', { candidate: 'Sliced ham' }], ['Tea', { candidate: 'Tea' }], ['Coffee', { candidate: 'Coffee' }],
  ['Breakfast cereal', { candidate: 'Breakfast cereal' }], ['Porridge oats', { candidate: 'Porridge oats' }], ['Dry pasta', { candidate: 'Dry pasta' }],
  ['Tinned tomatoes', { candidate: 'Tinned tomatoes' }], ['Baked beans', { candidate: 'Baked beans' }], ['Yogurt', { candidate: 'Yogurt' }],
  ['Fruit juice', { candidate: 'Fruit juice' }], ['Brown and seeded bread', { candidate: 'Brown and seeded bread' }], ['Spreads and margarine', { candidate: 'Spreads and margarine' }],
  ['Kitchen roll', { candidate: 'Kitchen roll' }], ['Laundry detergent', { candidate: 'Laundry detergent' }], ['Bin bags and foil', { candidate: 'Bin bags and foil' }],
];
const args = process.argv.slice(2);
const opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
async function load(): Promise<{ rows: Row[]; source: string }> {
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
const has = (n: string, p: string) => n.includes(` ${normaliseName(p)} `);
function candidateFor(name: string): string {
  const n = ` ${normaliseName(name)} `;
  for (const [label, inc, exc = []] of CANDIDATES) if (inc.some(p => has(n, p)) && !exc.some(p => has(n, p))) return label;
  return 'Other / unclassified';
}
async function main() {
const { rows, source } = await load();
const freqFile = opt('--frequency');
const freq: Record<string, number> | null = freqFile ? JSON.parse(readFileSync(freqFile, 'utf8')) : null;
let verified = 0, covered = 0, ambiguous = 0, unverifiedUrl = 0;
const perIllustration: Record<string, number> = {}; const gaps: Record<string, { count: number; examples: string[] }> = {};
for (const r of rows) {
  if (r.image_url) unverifiedUrl++;
  if (PRODUCT_ASSETS[r.id]?.kind === 'verified') { verified++; continue; }
  const m = matchIllustration(r.canonical_name, r.category);
  if (m.status === 'matched') { covered++; perIllustration[m.entry.id] = (perIllustration[m.entry.id] ?? 0) + 1; continue; }
  if (m.status === 'ambiguous') ambiguous++;
  const c = candidateFor(r.canonical_name); const g = (gaps[c] ??= { count: 0, examples: [] }); g.count++; if (g.examples.length < 3) g.examples.push(r.canonical_name);
}
const fallback = rows.length - verified - covered;
const pct = (n: number) => `${((100 * n) / Math.max(1, rows.length)).toFixed(1)}%`;
const top = Number(opt('--top') ?? 30);
const ranked = Object.entries(gaps).filter(([k]) => k !== 'Other / unclassified')
  .sort((a, b) => (freq ? (freq[b[0]] ?? 0) - (freq[a[0]] ?? 0) : 0) || b[1].count - a[1].count).slice(0, top);
let cumulative = covered;
const md = [
  `# Illustration coverage report`, '', `Source: ${source}. Read-only.`, '',
  '| Measure | Products | Share |', '|---|---:|---:|',
  `| Catalogue products assessed | ${rows.length} | 100% |`,
  `| With verified photography | ${verified} | ${pct(verified)} |`,
  `| Covered by the 12 illustrations | ${covered} | ${pct(covered)} |`,
  `| Requiring a neutral fallback | ${fallback} | ${pct(fallback)} |`,
  `| (of which uncertain: fits two illustrations) | ${ambiguous} | ${pct(ambiguous)} |`, '',
  `Retailer image URLs present on ${unverifiedUrl} products are unverified and are not displayed or counted as photography.`, '',
  '## Coverage by illustration', '', '| Illustration | Products |', '|---|---:|',
  ...Object.entries(perIllustration).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`), '',
  `## Next ${top} illustration categories`, '',
  freq ? 'Ranked by the supplied shopping-frequency weights, then by uncovered products.'
    : 'Ranked by uncovered catalogue products. No reliable shopping-frequency data was available (list, basket and order data are not accessible to this report), so frequency could not be used.',
  '', '| # | Category | Uncovered products | Incremental coverage | Cumulative coverage | Examples |', '|---:|---|---:|---:|---:|---|',
  ...ranked.map(([k, g], i) => { cumulative += g.count; return `| ${i + 1} | ${k} | ${g.count} | +${pct(g.count)} | ${pct(cumulative)} | ${g.examples.join('; ')} |`; }), '',
  `Unclassified uncovered products: ${gaps['Other / unclassified']?.count ?? 0}.`, '',
  `Starting point: ${pct(covered)} covered by the 12 existing illustrations; the cumulative column adds each category in rank order.`, '',
  '## Everyday staples', '', 'Editorial list (homepage example basket plus common weekly-shop basics), shown separately from the ranking above. Not derived from purchase data.', '',
  '| Staple | Status | Products | Rank in list above |', '|---|---|---:|---:|',
  ...STAPLES.map(([label, ref]) => {
    if (ref.illustration) return `| ${label} | Covered (${ref.illustration}) | ${perIllustration[ref.illustration] ?? 0} | - |`;
    const g = gaps[ref.candidate!]; const rank = ranked.findIndex(([k]) => k === ref.candidate);
    return `| ${label} | Needs illustration | ${g?.count ?? 0} | ${rank >= 0 ? rank + 1 : 'not in top ' + top} |`;
  }), '',
];
const out = opt('--out');
if (out) writeFileSync(out, md.join('\n')); else console.log(md.join('\n'));
}
main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
