import type { Order } from './types';

/** 10 points for every 1 JD spent, boosted by tier. */
export const POINTS_PER_JD = 10;
export const WELCOME_BONUS = 100;
/** Buy 5 sandwiches / salads, the 6th is free (matches the Dec campaign stamp card). */
export const STAMPS_FOR_FREE = 5;

export interface Tier {
  id: 'bronze' | 'silver' | 'gold';
  en: string;
  ar: string;
  min: number; // lifetime points
  multiplier: number;
  perks: string[];
  perksAr: string[];
}

export const TIERS: Tier[] = [
  { id: 'bronze', en: 'Bronze', ar: 'برونزي', min: 0, multiplier: 1, perks: ['10 pts per JD', 'Birthday sandwich'], perksAr: ['10 نقاط لكل دينار', 'ساندويش عيد ميلادك'] },
  { id: 'silver', en: 'Silver', ar: 'فضي', min: 1500, multiplier: 1.25, perks: ['+25% points', 'Free drink every month'], perksAr: ['+25% نقاط', 'مشروب مجاني كل شهر'] },
  { id: 'gold', en: 'Gold', ar: 'ذهبي', min: 4000, multiplier: 1.5, perks: ['+50% points', 'Skip-the-line pickup', 'Early access to new subs'], perksAr: ['+50% نقاط', 'استلام بدون دور', 'تجرب الساندويشات الجديدة أول'] },
];

export function tierFor(lifetime: number): { tier: Tier; next: Tier | null; progress: number } {
  let i = 0;
  for (let k = 0; k < TIERS.length; k++) if (lifetime >= TIERS[k].min) i = k;
  const tier = TIERS[i];
  const next = TIERS[i + 1] ?? null;
  const progress = next ? (lifetime - tier.min) / (next.min - tier.min) : 1;
  return { tier, next, progress: Math.max(0, Math.min(1, progress)) };
}

export interface Reward {
  id: string;
  en: string;
  ar: string;
  cost: number;
  emoji: string;
  /** what goes into the cart when redeemed */
  grants: { kind: 'item'; itemId: string } | { kind: 'addon'; label: string; value: number };
}

export const REWARDS: Reward[] = [
  { id: 'r-drink', en: 'Free Soft Drink', ar: 'مشروب مجاني', cost: 150, emoji: '🥤', grants: { kind: 'addon', label: 'Soft drink', value: 0.75 } },
  { id: 'r-fries', en: 'Free Fries', ar: 'بطاطا مجانية', cost: 250, emoji: '🍟', grants: { kind: 'addon', label: 'Fries', value: 1.0 } },
  { id: 'r-toastie', en: 'Free Toastie', ar: 'توستز مجاني', cost: 300, emoji: '🥪', grants: { kind: 'item', itemId: 'ts-halloumi' } },
  { id: 'r-salad', en: 'Free Veggie Salad', ar: 'سلطة خضار مجانية', cost: 600, emoji: '🥗', grants: { kind: 'item', itemId: 'sl-veggie' } },
  { id: 'r-sub', en: 'Free Roasted Chicken Sub', ar: 'ساندويش دجاج مشوي مجاني', cost: 800, emoji: '🔥', grants: { kind: 'item', itemId: 'sw-roasted-chicken' } },
];

export interface Challenge {
  id: string;
  en: string;
  ar: string;
  bonus: number;
  target: number;
  measure: (orders: Order[]) => number;
}

const weekAgo = () => Date.now() - 7 * 24 * 3600 * 1000;

export const CHALLENGES: Challenge[] = [
  {
    id: 'c-salad',
    en: 'Order a salad this week',
    ar: 'اطلب سلطة هالأسبوع',
    bonus: 50,
    target: 1,
    measure: (o) => o.filter((x) => x.createdAt > weekAgo()).flatMap((x) => x.lines).filter((l) => l.itemId.startsWith('sl-')).length,
  },
  {
    id: 'c-explorer',
    en: 'Try 3 different sandwiches',
    ar: 'جرّب 3 ساندويشات مختلفة',
    bonus: 150,
    target: 3,
    measure: (o) => new Set(o.flatMap((x) => x.lines).filter((l) => l.itemId.startsWith('sw-')).map((l) => l.itemId)).size,
  },
  {
    id: 'c-protein',
    en: 'Protein Month: 4 orders in December',
    ar: 'شهر البروتين: 4 طلبات بشهر 12',
    bonus: 200,
    target: 4,
    measure: (o) => o.filter((x) => new Date(x.createdAt).getMonth() === 11).length,
  },
];

export function pointsFor(total: number, lifetime: number) {
  return Math.floor(total * POINTS_PER_JD * tierFor(lifetime).tier.multiplier);
}
