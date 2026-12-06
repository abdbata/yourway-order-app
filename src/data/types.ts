
export type Kind = 'sandwich' | 'salad' | 'toastie';

export interface MenuItem {
  id: string;
  kind: Kind;
  en: string;
  ar: string;
  line: string;
  price: number;
  combo: number | null;
  kcal: number;
  protein: number;
  fat: number;
  image: number; // require()d asset id
}

export type IngredientGroup = 'bread' | 'cheese' | 'veggie' | 'sauce' | 'extra';

export interface Ingredient {
  id: string;
  group: IngredientGroup;
  en: string;
  ar: string;
  /** extra price in JOD (0 = free) */
  price: number;
  kcal: number;
  protein: number;
  /** main colour used by the visualiser and the chip swatch */
  color: string;
}

export interface Build {
  bread: string | null;
  toasted: boolean;
  cheese: string | null;
  veggies: string[];
  sauces: string[];
  extras: string[];
  combo: boolean;
}

export interface CartLine {
  key: string;
  itemId: string;
  build: Build | null;
  qty: number;
  unitPrice: number;
  /** set when the line was paid with points */
  rewardId?: string;
  note?: string;
}

export interface Order {
  id: string;
  createdAt: number;
  lines: CartLine[];
  total: number;
  pointsEarned: number;
  pointsSpent: number;
  stampsEarned: number;
  pickup: 'pickup' | 'dine-in';
  status: 'received' | 'preparing' | 'ready' | 'collected';
}
