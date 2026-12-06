import type { Build, Ingredient, IngredientGroup, MenuItem } from './types';

// Extra prices are placeholders (JOD) until management confirms them.
export const INGREDIENTS: Ingredient[] = [
  // Breads
  { id: 'white', group: 'bread', en: 'White', ar: 'أبيض', price: 0, kcal: 0, protein: 0, color: '#F2C27B' },
  { id: 'wheat', group: 'bread', en: 'Wheat', ar: 'قمح', price: 0, kcal: 0, protein: 0, color: '#B9793E' },
  { id: 'multigrain', group: 'bread', en: 'Multigrain', ar: 'حبوب', price: 0, kcal: 20, protein: 1, color: '#9C6433' },
  { id: 'oregano', group: 'bread', en: 'Oregano & Parmesan', ar: 'زعتر وبارميزان', price: 0, kcal: 30, protein: 1, color: '#D9A55E' },
  // Cheese
  { id: 'american', group: 'cheese', en: 'American', ar: 'أمريكي', price: 0, kcal: 60, protein: 3, color: '#FFB627' },
  { id: 'mozzarella', group: 'cheese', en: 'Mozzarella', ar: 'موزاريلا', price: 0, kcal: 70, protein: 5, color: '#FFF4D6' },
  { id: 'cheddar', group: 'cheese', en: 'Cheddar', ar: 'شيدر', price: 0, kcal: 80, protein: 5, color: '#F28C1E' },
  // Veggies (free)
  { id: 'lettuce', group: 'veggie', en: 'Lettuce', ar: 'خس', price: 0, kcal: 3, protein: 0, color: '#7BC043' },
  { id: 'tomato', group: 'veggie', en: 'Tomato', ar: 'بندورة', price: 0, kcal: 5, protein: 0, color: '#E8372C' },
  { id: 'cucumber', group: 'veggie', en: 'Cucumber', ar: 'خيار', price: 0, kcal: 3, protein: 0, color: '#4E9A3A' },
  { id: 'onion', group: 'veggie', en: 'Red Onion', ar: 'بصل', price: 0, kcal: 5, protein: 0, color: '#B5517E' },
  { id: 'pepper', group: 'veggie', en: 'Green Pepper', ar: 'فلفل حلو', price: 0, kcal: 3, protein: 0, color: '#2E8B3E' },
  { id: 'pickles', group: 'veggie', en: 'Pickles', ar: 'مخلل', price: 0, kcal: 2, protein: 0, color: '#8DA33B' },
  { id: 'olives', group: 'veggie', en: 'Black Olives', ar: 'زيتون', price: 0, kcal: 10, protein: 0, color: '#2B2420' },
  { id: 'jalapeno', group: 'veggie', en: 'Jalapeños', ar: 'هالابينو', price: 0, kcal: 2, protein: 0, color: '#3F8F2F' },
  { id: 'corn', group: 'veggie', en: 'Sweet Corn', ar: 'ذرة', price: 0, kcal: 15, protein: 0, color: '#F7D33A' },
  // Sauces (free, up to 3)
  { id: 'mayo', group: 'sauce', en: 'Mayo', ar: 'مايونيز', price: 0, kcal: 90, protein: 0, color: '#FBF3DA' },
  { id: 'garlic', group: 'sauce', en: 'Garlic', ar: 'ثوم', price: 0, kcal: 80, protein: 0, color: '#FFFDF2' },
  { id: 'ranch', group: 'sauce', en: 'Ranch', ar: 'رانش', price: 0, kcal: 70, protein: 0, color: '#F1EEDF' },
  { id: 'bbq', group: 'sauce', en: 'BBQ', ar: 'باربيكيو', price: 0, kcal: 45, protein: 0, color: '#6B2B16' },
  { id: 'chipotle', group: 'sauce', en: 'Chipotle', ar: 'تشيبوتلي', price: 0, kcal: 80, protein: 0, color: '#E07A2D' },
  { id: 'honeymustard', group: 'sauce', en: 'Honey Mustard', ar: 'عسل وخردل', price: 0, kcal: 50, protein: 0, color: '#E9B824' },
  { id: 'sweetchili', group: 'sauce', en: 'Sweet Chili', ar: 'سويت تشيلي', price: 0, kcal: 40, protein: 0, color: '#E0412B' },
  { id: 'ketchup', group: 'sauce', en: 'Ketchup', ar: 'كاتشب', price: 0, kcal: 20, protein: 0, color: '#C1121F' },
  // Paid extras
  { id: 'xprotein', group: 'extra', en: 'Double Protein', ar: 'بروتين دبل', price: 1.0, kcal: 150, protein: 20, color: '#A0522D' },
  { id: 'xcheese', group: 'extra', en: 'Extra Cheese', ar: 'جبنة إضافية', price: 0.35, kcal: 70, protein: 4, color: '#FFB627' },
];

export const ING: Record<string, Ingredient> = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));

export const byGroup = (g: IngredientGroup) => INGREDIENTS.filter((i) => i.group === g);

export const MAX_SAUCES = 3;

export function defaultBuild(item: MenuItem): Build {
  return {
    bread: item.kind === 'sandwich' ? 'wheat' : null,
    toasted: item.kind === 'sandwich',
    cheese: item.kind === 'sandwich' ? 'american' : null,
    veggies: ['lettuce', 'tomato', 'cucumber'],
    sauces: [],
    extras: [],
    combo: false,
  };
}

export function buildIds(b: Build): string[] {
  return [b.bread, b.cheese, ...b.veggies, ...b.sauces, ...b.extras].filter(Boolean) as string[];
}

export function unitPrice(item: MenuItem, b: Build | null): number {
  if (!b) return item.price;
  const base = b.combo && item.combo ? item.combo : item.price;
  const extras = buildIds(b).reduce((s, id) => s + (ING[id]?.price ?? 0), 0);
  return round(base + extras);
}

/** Menu nutrition is for wheat bread without sauce and cheese; add what the guest picked. */
export function nutrition(item: MenuItem, b: Build | null) {
  let kcal = item.kcal;
  let protein = item.protein;
  if (b) {
    for (const id of buildIds(b)) {
      kcal += ING[id]?.kcal ?? 0;
      protein += ING[id]?.protein ?? 0;
    }
  }
  return { kcal, protein };
}

export function describeBuild(b: Build | null, lang: 'en' | 'ar' = 'en'): string {
  if (!b) return '';
  const nm = (id: string) => (lang === 'ar' ? ING[id].ar : ING[id].en);
  const ar = lang === 'ar';
  const parts: string[] = [];
  if (b.bread) parts.push(`${nm(b.bread)}${b.toasted ? (ar ? ' · محمّص' : ' · toasted') : ''}`);
  if (b.cheese) parts.push(nm(b.cheese));
  if (b.veggies.length) parts.push(b.veggies.map(nm).join(ar ? '، ' : ', '));
  if (b.sauces.length) parts.push(b.sauces.map(nm).join(' + '));
  if (b.extras.length) parts.push(b.extras.map(nm).join(ar ? '، ' : ', '));
  if (b.combo) parts.push(ar ? 'وجبة: بطاطا + مشروب' : 'Combo: fries + drink');
  return parts.join(' • ');
}

export const round = (n: number) => Math.round(n * 100) / 100;
export const jod = (n: number) => `${n.toFixed(2)} JD`;
