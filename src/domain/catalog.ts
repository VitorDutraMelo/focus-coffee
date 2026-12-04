import type { ShopCategory } from './types';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  /** 0 = starter item given for free during onboarding. */
  price: number;
  featured?: boolean;
}

export const SHOP_CATEGORIES: ShopCategory[] = [
  'tables',
  'chairs',
  'plants',
  'lighting',
  'machines',
  'decor',
  'walls',
  'floors',
];

// Display names live in the i18n dictionaries under `items.<id>`.
export const CATALOG: ShopItem[] = [
  // Tables
  { id: 'table-oak', category: 'tables', price: 0 },
  { id: 'table-marble', category: 'tables', price: 450 },
  { id: 'table-blue', category: 'tables', price: 700 },
  // Chairs
  { id: 'chair-wood', category: 'chairs', price: 0 },
  { id: 'chair-armchair', category: 'chairs', price: 800, featured: true },
  { id: 'chair-velvet', category: 'chairs', price: 650 },
  // Plants
  { id: 'plant-sprout', category: 'plants', price: 0 },
  { id: 'plant-hanging', category: 'plants', price: 350, featured: true },
  { id: 'plant-monstera', category: 'plants', price: 500 },
  { id: 'plant-cactus', category: 'plants', price: 200 },
  // Lighting
  { id: 'light-bulb', category: 'lighting', price: 0 },
  { id: 'light-coffee', category: 'lighting', price: 600, featured: true },
  { id: 'light-string', category: 'lighting', price: 400 },
  // Machines
  { id: 'machine-drip', category: 'machines', price: 0 },
  { id: 'machine-espresso', category: 'machines', price: 900 },
  { id: 'machine-copper', category: 'machines', price: 1200 },
  // Decor
  { id: 'decor-chalkboard', category: 'decor', price: 0 },
  { id: 'decor-bookshelf', category: 'decor', price: 550 },
  { id: 'decor-painting', category: 'decor', price: 300 },
  { id: 'decor-neon', category: 'decor', price: 750 },
  // Walls
  { id: 'wall-cream', category: 'walls', price: 0 },
  { id: 'wall-mint', category: 'walls', price: 250 },
  { id: 'wall-brick', category: 'walls', price: 400 },
  { id: 'wall-blue', category: 'walls', price: 350 },
  // Floors
  { id: 'floor-oak', category: 'floors', price: 0 },
  { id: 'floor-checker', category: 'floors', price: 300 },
  { id: 'floor-terracotta', category: 'floors', price: 350 },
];

const BY_ID = new Map(CATALOG.map((i) => [i.id, i]));

export function getItem(id: string): ShopItem | undefined {
  return BY_ID.get(id);
}

export const STARTER_EQUIPPED: Record<ShopCategory, string> = {
  tables: 'table-oak',
  chairs: 'chair-wood',
  plants: 'plant-sprout',
  lighting: 'light-bulb',
  machines: 'machine-drip',
  decor: 'decor-chalkboard',
  walls: 'wall-cream',
  floors: 'floor-oak',
};

export const STARTER_OWNED = CATALOG.filter((i) => i.price === 0).map((i) => i.id);
