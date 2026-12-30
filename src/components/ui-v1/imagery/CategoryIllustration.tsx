/**
 * Original line illustrations (forest-green outline on a soft pastel tile) for product categories. They are
 * category symbols, never imitation packaging, and carry no brand marks. Drawn on a 96x96 grid.
 */
export type IllustrationKind =
  | 'milk' | 'bread' | 'eggs' | 'butter' | 'cheese' | 'rice' | 'pasta' | 'cereal' | 'fruit' | 'vegetables'
  | 'meat' | 'fish' | 'canned' | 'soup' | 'beverages' | 'frozen' | 'cleaning' | 'toiletRoll' | 'wipes' | 'toiletries' | 'baby' | 'pet' | 'general';

export const ILLUSTRATION_LABELS: Record<IllustrationKind, string> = {
  milk: 'Milk', bread: 'Bread', eggs: 'Eggs', butter: 'Butter', cheese: 'Cheese', rice: 'Rice', pasta: 'Pasta',
  cereal: 'Cereal', fruit: 'Fruit', vegetables: 'Vegetables', meat: 'Meat', fish: 'Fish', canned: 'Tinned food',
  beverages: 'Drinks', frozen: 'Frozen food', cleaning: 'Washing-up and cleaning', toiletRoll: 'Toilet roll', wipes: 'Wipes', soup: 'Soup', toiletries: 'Toiletries', baby: 'Baby products',
  pet: 'Pet food', general: 'Groceries',
};

const BG: Record<IllustrationKind, string> = {
  milk: '#EAF4FB', bread: '#FBF0DF', eggs: '#FBF4E4', butter: '#FFF6D6', cheese: '#FFF3D1', rice: '#F3F1EA', pasta: '#FBF0DF',
  cereal: '#FBEEDD', fruit: '#FDECEA', vegetables: '#EAF8DF', meat: '#FBE9E7', fish: '#E8F3F7', canned: '#FDEEE8',
  beverages: '#EAF4FB', frozen: '#EAF2FB', cleaning: '#EAF8DF', toiletRoll: '#F1F4F8', wipes: '#EEF6F4', soup: '#FBEEE4', toiletries: '#EEF0FB', baby: '#F6EEFB', pet: '#FBF0E6', general: '#EAF8DF',
};

const P = { stroke: '#003D19', strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
const leaf = '#5CC022';

const ART: Record<IllustrationKind, React.ReactNode> = {
  milk: <><path {...P} d="M38 20h20v10H38z" /><path {...P} d="M36 30h24l5 10v33a7 7 0 0 1-7 7H38a7 7 0 0 1-7-7V40z" /><path {...P} d="M31 52h34" /><path {...P} d="M31 64h34" /></>,
  bread: <><path {...P} d="M18 50c0-12 11-20 30-20s30 8 30 20c0 4-3 6-6 6v17a5 5 0 0 1-5 5H29a5 5 0 0 1-5-5V56c-3 0-6-2-6-6z" /><path {...P} d="M38 39l4 8M50 37l4 8M62 39l3 7" /></>,
  eggs: <><path {...P} d="M38 24c9 0 17 15 17 28a17 17 0 0 1-34 0c0-13 8-28 17-28z" /><path {...P} d="M63 36c7 0 13 11 13 21a13 13 0 0 1-17 12" /></>,
  butter: <><path {...P} d="M16 54l22-14h42v18L58 72H16z" /><path {...P} d="M16 54h42v18M58 54l22-14" /><path {...P} d="M30 47h30" /></>,
  cheese: <><path {...P} d="M16 62L72 34v28z" /><path {...P} d="M16 62h56v14H16z" /><circle {...P} cx="50" cy="54" r="3.5" /><circle {...P} cx="31" cy="69" r="3" /><circle {...P} cx="61" cy="69" r="2.5" /></>,
  rice: <><path {...P} d="M16 50h64a32 32 0 0 1-64 0z" /><path {...P} d="M23 50c4-10 13-15 25-15s21 5 25 15" /><path {...P} d="M36 41l2 2M48 38v3M59 42l-2 2M42 46h2M54 46h2" /></>,
  pasta: <><path {...P} d="M24 64l18-26 7 5-18 26z" /><path {...P} d="M42 70l18-26 7 5-18 26z" /><path {...P} d="M52 40l18-20 6 5-18 20z" /></>,
  cereal: <><path {...P} d="M24 16h30v46H24z" /><path {...P} d="M30 28h18M30 36h12" /><path {...P} d="M42 58h40a20 20 0 0 1-40 0z" /><path {...P} d="M50 55l3-4M60 54l2-4M70 55l-2-4" /></>,
  fruit: <><path {...P} d="M48 34c-6-6-23-4-23 14 0 17 13 30 23 25 10 5 23-8 23-25 0-18-17-20-23-14z" /><path {...P} d="M48 34c0-7 2-11 6-13" /><path d="M54 24c6-6 13-6 16-3-4 5-10 6-16 3z" fill={leaf} /></>,
  vegetables: <><path {...P} d="M26 76l32-40a9 9 0 0 1 13 12z" /><path {...P} d="M40 58l5 4M48 48l5 4" /><path d="M64 34c1-9-1-15-6-19M68 37c7-4 14-4 18 1M67 35c5-7 6-13 3-18" stroke={leaf} strokeWidth="3" strokeLinecap="round" fill="none" /></>,
  meat: <><path {...P} d="M26 40c7-15 31-17 41-6s8 31-8 37-39 0-35-11c-4-6-2-14 2-20z" /><path {...P} d="M40 46c4-6 14-6 18 0s-2 12-9 12-11-6-9-12z" /></>,
  fish: <><path {...P} d="M16 48c11-15 36-19 52 0-16 19-41 15-52 0z" /><path {...P} d="M68 48l14-12v24z" /><circle cx="30" cy="45" r="2.5" fill="#003D19" /><path {...P} d="M44 40c3 5 3 11 0 16" /></>,
  canned: <><ellipse {...P} cx="48" cy="26" rx="20" ry="6" /><path {...P} d="M28 26v44c0 3.3 9 6 20 6s20-2.7 20-6V26" /><path {...P} d="M28 40c0 3.3 9 6 20 6s20-2.7 20-6M28 58c0 3.3 9 6 20 6s20-2.7 20-6" /></>,
  beverages: <><path {...P} d="M42 14h12v11l6 10v39a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6V35l6-10z" /><path {...P} d="M36 50h24M36 62h24" /></>,
  frozen: <><path {...P} d="M48 18v60M22 33l52 30M22 63l52-30" /><path {...P} d="M41 22l7 6 7-6M41 74l7-6 7 6M20 42l9-1-3-8M76 54l-9 1 3 8M20 54l9 1-3 8M76 42l-9-1 3-8" /></>,
  cleaning: <><path {...P} d="M42 24h12v12H42z" /><path {...P} d="M34 36h28v38a7 7 0 0 1-7 7H41a7 7 0 0 1-7-7z" /><path {...P} d="M48 48c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" /><circle {...P} cx="70" cy="28" r="3" /><circle {...P} cx="76" cy="40" r="2" /></>,
  toiletRoll: <><ellipse {...P} cx="40" cy="30" rx="16" ry="7" /><path {...P} d="M24 30v38c0 3.9 7.2 7 16 7s16-3.1 16-7V30" /><ellipse {...P} cx="40" cy="30" rx="5" ry="2.2" /><path {...P} d="M56 58h18v10H56" /><path {...P} d="M64 58v10" /></>,
  wipes: <><rect {...P} x="18" y="34" width="60" height="38" rx="9" /><path {...P} d="M36 34c2-8 22-8 24 0" /><path {...P} d="M38 30c4-6 16-6 20 0" /><path {...P} d="M30 56h36M30 64h24" /></>,
  soup: <><path {...P} d="M18 48h60a30 26 0 0 1-60 0z" /><path {...P} d="M14 48h68" /><path {...P} d="M38 38c-3-4 3-6 0-10M48 38c-3-4 3-6 0-10M58 38c-3-4 3-6 0-10" /><path {...P} d="M36 78h24" /></>,
  toiletries: <><path {...P} d="M18 38h46l12 10-12 10H18z" /><path {...P} d="M76 44h6v8h-6" /><path {...P} d="M18 38v20M28 44h20" /></>,
  baby: <><path {...P} d="M38 38h20v36a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7z" /><path {...P} d="M41 38c0-9 3-15 7-17 4 2 7 8 7 17" /><path {...P} d="M36 38h24M38 52h8M38 62h8" /></>,
  pet: <><path {...P} d="M18 62h60l-7 14H25z" /><ellipse {...P} cx="48" cy="40" rx="7" ry="6" /><circle {...P} cx="36" cy="30" r="4" /><circle {...P} cx="48" cy="24" r="4" /><circle {...P} cx="60" cy="30" r="4" /></>,
  general: <><path {...P} d="M24 34h48l-4 44H28z" /><path {...P} d="M38 34v-6a10 10 0 0 1 20 0v6" /><path d="M58 22c5-6 12-7 16-4-3 6-10 7-16 4z" fill={leaf} /></>,
};

export function CategoryIllustration({ kind, className = '', decorative = true, tile = true }: { kind: IllustrationKind; className?: string; decorative?: boolean; tile?: boolean }) {
  return <svg viewBox="0 0 96 96" className={className} role={decorative ? undefined : 'img'} aria-hidden={decorative || undefined}
    aria-label={decorative ? undefined : `Illustration: ${ILLUSTRATION_LABELS[kind]}`} focusable="false">
    {tile && <rect width="96" height="96" rx="18" fill={BG[kind]} />}
    {ART[kind]}
  </svg>;
}

export const ILLUSTRATION_KINDS = Object.keys(ART) as IllustrationKind[];

// Name keywords, used only when the category is unknown. Returns null when nothing applies, which selects the
// plain package symbol rather than a misleading picture.
const NAME_RULES: Array<[RegExp, IllustrationKind]> = [
  // Non-food first, so "Lemon Washing Up Liquid" is cleaning, not fruit.
  [/\bwipes\b/i, 'wipes'], [/\b(?:toilet tissue|toilet roll|kitchen roll|tissues?)\b/i, 'toiletRoll'],
  [/\b(?:washing up|detergent|cleaner|bleach|laundry|bin bags)\b/i, 'cleaning'],
  [/\b(?:toothpaste|shampoo|shower gel|deodorant|soap|toothbrush)\b/i, 'toiletries'], [/\b(?:nappies|baby|infant)\b/i, 'baby'],
  [/\b(?:milk|cream)\b/i, 'milk'], [/\b(?:bread|sliced pan|white pan|brown pan|loaf|bagels?|wraps?|pitta)\b/i, 'bread'], [/\beggs?\b/i, 'eggs'],
  [/\bbutter\b/i, 'butter'], [/\b(?:cheese|cheddar|mozzarella|brie)\b/i, 'cheese'], [/\brice\b/i, 'rice'],
  [/\b(?:pasta|penne|spaghetti|fusilli|noodles?)\b/i, 'pasta'], [/\b(?:cereal|weetabix|cornflakes|porridge|oats|granola|muesli)\b/i, 'cereal'],
  [/\bsoups?\b/i, 'soup'], [/\b(?:tinned|canned|beans|chopped tomatoes)\b/i, 'canned'], [/\b(?:apples?|bananas?|oranges?|grapes|berries|pears?|lemons?)\b/i, 'fruit'],
  [/\b(?:carrots?|onions?|broccoli|potatoes?|peppers?|lettuce|cabbage|mushrooms?|spinach)\b/i, 'vegetables'],
  [/\b(?:chicken|beef|pork|lamb|mince|sausages?|bacon|rashers|ham)\b/i, 'meat'], [/\b(?:fish|salmon|cod|tuna|haddock|prawns?)\b/i, 'fish'],
  [/\b(?:dog|cat|pet)\b/i, 'pet'], [/\b(?:juice|water|cola|tea|coffee|squash|lemonade)\b/i, 'beverages'], [/\bfrozen\b/i, 'frozen'],
];
const CATEGORY_RULES: Record<string, IllustrationKind> = {
  dairy: 'milk', meat: 'meat', vegetables: 'vegetables', fruit: 'fruit', bakery: 'bread', breakfast: 'cereal', 'pasta-and-rice': 'pasta',
  tinned: 'canned', beverages: 'beverages', frozen: 'frozen', household: 'cleaning', 'personal-care': 'toiletries', fish: 'fish', baby: 'baby',
  'pet-care': 'pet', 'dairy-alternatives': 'milk',
};
/**
 * Neutral fallback symbol. The catalogue category decides when it is known, so a name never pulls in a misleading
 * product symbol (e.g. "Dairy Milk" chocolate in Snacks gets no milk carton). Name keywords are used only when the
 * category is missing or unmapped.
 */
export function illustrationFor(name: string, category?: string | null): IllustrationKind | null {
  const slug = (category ?? '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (slug) return CATEGORY_RULES[slug] ?? null;
  for (const [pattern, kind] of NAME_RULES) if (pattern.test(name)) return kind;
  return null;
}
