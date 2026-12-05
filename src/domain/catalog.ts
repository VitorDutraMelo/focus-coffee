import type { AchievementId, CoreCategory, Equipped, OptionalCategory, ShopCategory } from './types';

export type ItemTheme = 'botanical' | 'retro' | 'night' | 'classic';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  /** 0 = starter item given for free. */
  price: number;
  featured?: boolean;
  /** Requirements before the item can be bought (coins are always the only currency). */
  unlock?: { level?: number; stage?: number; achievement?: AchievementId };
  theme?: ItemTheme;
  /** Coin items are never premium. Items sold for real money live in PAID_ITEMS (monetization.ts). */
  premium?: false;
  /** Set only on PAID_ITEMS: the pack or the Premium subscription that unlocks the item. */
  paid?: string;
}

export const CORE_CATEGORIES: CoreCategory[] = ['tables', 'chairs', 'plants', 'lighting', 'machines', 'decor', 'walls', 'floors', 'rugs', 'shelves'];
export const OPTIONAL_CATEGORIES: OptionalCategory[] = ['sofas', 'frames', 'accessories'];

export const SHOP_CATEGORIES: ShopCategory[] = [
  'tables',
  'chairs',
  'sofas',
  'plants',
  'lighting',
  'machines',
  'decor',
  'frames',
  'shelves',
  'accessories',
  'rugs',
  'walls',
  'floors',
];

export function isOptionalCategory(c: ShopCategory): c is OptionalCategory {
  return (OPTIONAL_CATEGORIES as string[]).includes(c);
}

// Display names live in the i18n dictionaries under `items.<id>`.
// The 27 V1.0 items keep their ids and prices exactly as they were.
export const CATALOG: ShopItem[] = [
  // Tables
  { id: 'table-oak', category: 'tables', price: 0 },
  { id: 'table-marble', category: 'tables', price: 450 },
  { id: 'table-blue', category: 'tables', price: 700 },
  { id: 'table-pink', category: 'tables', price: 520, theme: 'retro' },
  { id: 'table-walnut', category: 'tables', price: 980, unlock: { level: 8 }, theme: 'classic' },
  // Chairs
  { id: 'chair-wood', category: 'chairs', price: 0 },
  { id: 'chair-armchair', category: 'chairs', price: 800, featured: true },
  { id: 'chair-velvet', category: 'chairs', price: 650 },
  { id: 'chair-stool', category: 'chairs', price: 380, theme: 'retro' },
  { id: 'chair-rattan', category: 'chairs', price: 720, theme: 'botanical' },
  // Sofas (optional)
  { id: 'sofa-blue', category: 'sofas', price: 1100, featured: true },
  { id: 'sofa-pink', category: 'sofas', price: 1250, theme: 'retro' },
  { id: 'sofa-chesterfield', category: 'sofas', price: 1800, unlock: { level: 12 }, theme: 'classic' },
  { id: 'sofa-green', category: 'sofas', price: 2200, unlock: { stage: 3 }, theme: 'botanical' },
  // Plants
  { id: 'plant-sprout', category: 'plants', price: 0 },
  { id: 'plant-hanging', category: 'plants', price: 350, featured: true },
  { id: 'plant-monstera', category: 'plants', price: 500 },
  { id: 'plant-cactus', category: 'plants', price: 200 },
  { id: 'plant-fern', category: 'plants', price: 300, theme: 'botanical' },
  { id: 'plant-sunflower', category: 'plants', price: 420, theme: 'botanical' },
  { id: 'plant-olive', category: 'plants', price: 1400, unlock: { stage: 5 }, theme: 'botanical' },
  // Lighting
  { id: 'light-bulb', category: 'lighting', price: 0 },
  { id: 'light-coffee', category: 'lighting', price: 600, featured: true },
  { id: 'light-string', category: 'lighting', price: 400, theme: 'night' },
  { id: 'light-pendants', category: 'lighting', price: 850 },
  { id: 'light-lantern', category: 'lighting', price: 480, theme: 'night' },
  { id: 'light-brass', category: 'lighting', price: 1300, unlock: { level: 10 }, theme: 'classic' },
  // Machines
  { id: 'machine-drip', category: 'machines', price: 0 },
  { id: 'machine-espresso', category: 'machines', price: 900 },
  { id: 'machine-copper', category: 'machines', price: 1200 },
  { id: 'machine-pourover', category: 'machines', price: 650 },
  { id: 'machine-retro', category: 'machines', price: 1600, unlock: { level: 14 }, theme: 'retro' },
  // Decor
  { id: 'decor-chalkboard', category: 'decor', price: 0 },
  { id: 'decor-bookshelf', category: 'decor', price: 550 },
  { id: 'decor-painting', category: 'decor', price: 300 },
  { id: 'decor-neon', category: 'decor', price: 750, theme: 'night' },
  { id: 'decor-clock', category: 'decor', price: 450, theme: 'retro' },
  { id: 'decor-mirror', category: 'decor', price: 600, unlock: { achievement: 'stylist' }, theme: 'classic' },
  // Frames (optional)
  { id: 'frame-landscape', category: 'frames', price: 260 },
  { id: 'frame-abstract', category: 'frames', price: 320 },
  { id: 'frame-poster', category: 'frames', price: 380, unlock: { stage: 2 } },
  { id: 'frame-cat', category: 'frames', price: 300, unlock: { achievement: 'catLover' } },
  // Shelves
  { id: 'shelf-jars', category: 'shelves', price: 0 },
  { id: 'shelf-books', category: 'shelves', price: 420, theme: 'classic' },
  { id: 'shelf-mugs', category: 'shelves', price: 360 },
  { id: 'shelf-plants', category: 'shelves', price: 700, unlock: { stage: 4 }, theme: 'botanical' },
  // Accessories (optional, on the window sill)
  { id: 'acc-candles', category: 'accessories', price: 200, theme: 'night' },
  { id: 'acc-cakestand', category: 'accessories', price: 240 },
  { id: 'acc-teapot', category: 'accessories', price: 320 },
  { id: 'acc-records', category: 'accessories', price: 750, unlock: { stage: 3 }, theme: 'retro' },
  { id: 'acc-hourglass', category: 'accessories', price: 500, unlock: { achievement: 'deepFocus' } },
  // Rugs
  { id: 'rug-classic', category: 'rugs', price: 0 },
  { id: 'rug-stripes', category: 'rugs', price: 280 },
  { id: 'rug-leaf', category: 'rugs', price: 340, theme: 'botanical' },
  { id: 'rug-cloud', category: 'rugs', price: 400, unlock: { achievement: 'goalGetter' }, theme: 'night' },
  { id: 'rug-persian', category: 'rugs', price: 900, unlock: { level: 11 }, theme: 'classic' },
  // Walls
  { id: 'wall-cream', category: 'walls', price: 0 },
  { id: 'wall-mint', category: 'walls', price: 250, theme: 'botanical' },
  { id: 'wall-brick', category: 'walls', price: 400 },
  { id: 'wall-blue', category: 'walls', price: 350 },
  { id: 'wall-lavender', category: 'walls', price: 300 },
  { id: 'wall-wood', category: 'walls', price: 550, theme: 'classic' },
  { id: 'wall-starry', category: 'walls', price: 900, unlock: { stage: 4 }, theme: 'night' },
  // Floors
  { id: 'floor-oak', category: 'floors', price: 0 },
  { id: 'floor-checker', category: 'floors', price: 300, theme: 'retro' },
  { id: 'floor-terracotta', category: 'floors', price: 350 },
  { id: 'floor-herringbone', category: 'floors', price: 500, theme: 'classic' },
  { id: 'floor-bluetile', category: 'floors', price: 450 },
  { id: 'floor-stone', category: 'floors', price: 800, unlock: { level: 9 } },
];

const BY_ID = new Map(CATALOG.map((i) => [i.id, i]));

// Paid items (V1.2) are registered here so the café can draw and equip them; the coin
// catalogue (CATALOG) itself never contains anything sold for real money.
const PAID_REGISTRY = new Map<string, ShopItem>();
export function registerPaidItems(items: ShopItem[]): void {
  for (const i of items) PAID_REGISTRY.set(i.id, i);
}

export function getItem(id: string): ShopItem | undefined {
  return BY_ID.get(id) ?? PAID_REGISTRY.get(id);
}

export const STARTER_EQUIPPED: Equipped = {
  tables: 'table-oak',
  chairs: 'chair-wood',
  plants: 'plant-sprout',
  lighting: 'light-bulb',
  machines: 'machine-drip',
  decor: 'decor-chalkboard',
  walls: 'wall-cream',
  floors: 'floor-oak',
  rugs: 'rug-classic',
  shelves: 'shelf-jars',
};

export const STARTER_OWNED = CATALOG.filter((i) => i.price === 0).map((i) => i.id);

export interface UnlockContext {
  level: number;
  stage: number;
  achievements: Partial<Record<AchievementId, number>>;
}

/** Why an item can't be bought yet (null = unlocked). */
export function lockReason(item: ShopItem, ctx: UnlockContext): { level?: number; stage?: number; achievement?: AchievementId } | null {
  const u = item.unlock;
  if (!u) return null;
  if (u.level && ctx.level < u.level) return { level: u.level };
  if (u.stage && ctx.stage < u.stage) return { stage: u.stage };
  if (u.achievement && !ctx.achievements[u.achievement]) return { achievement: u.achievement };
  return null;
}
