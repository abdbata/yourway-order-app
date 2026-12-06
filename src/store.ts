import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { MENU } from './data/menu';
import { round, unitPrice } from './data/ingredients';
import { CHALLENGES, REWARDS, STAMPS_FOR_FREE, WELCOME_BONUS, pointsFor } from './data/loyalty';
import type { Build, CartLine, Order } from './data/types';

export const ITEM = Object.fromEntries(MENU.map((m) => [m.id, m]));

interface Profile {
  name: string;
  phone: string;
  memberId: string;
}

interface State {
  profile: Profile | null;
  points: number;
  lifetime: number;
  stamps: number;
  freeSubs: number;
  favourites: string[];
  claimedChallenges: string[];
  cart: CartLine[];
  orders: Order[];
  signUp: (name: string, phone: string) => void;
  deleteAccount: () => void;
  addToCart: (itemId: string, build: Build | null, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  redeem: (rewardId: string) => boolean;
  claimFreeSub: (itemId: string) => boolean;
  toggleFav: (itemId: string) => void;
  claimChallenge: (id: string) => void;
  placeOrder: (pickup: Order['pickup']) => Order | null;
  advanceOrder: (id: string) => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

const empty = {
  profile: null,
  points: 0,
  lifetime: 0,
  stamps: 0,
  freeSubs: 0,
  favourites: [] as string[],
  claimedChallenges: [] as string[],
  cart: [] as CartLine[],
  orders: [] as Order[],
};

export const cartTotal = (cart: CartLine[]) => round(cart.reduce((s, l) => s + (l.rewardId ? 0 : l.unitPrice * l.qty), 0));
export const cartCount = (cart: CartLine[]) => cart.reduce((s, l) => s + l.qty, 0);

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...empty,
      signUp: (name, phone) =>
        set((s) => ({
          profile: { name: name.trim(), phone: phone.trim(), memberId: 'YW' + Date.now().toString().slice(-8) },
          points: s.points + WELCOME_BONUS,
          lifetime: s.lifetime + WELCOME_BONUS,
        })),
      // App Store 5.1.1(v): accounts created in-app must be deletable in-app.
      deleteAccount: () => set({ ...empty }),
      addToCart: (itemId, build, qty = 1) => {
        const item = ITEM[itemId];
        if (!item) return;
        set((s) => ({ cart: [...s.cart, { key: uid(), itemId, build, qty, unitPrice: unitPrice(item, build) }] }));
      },
      setQty: (key, qty) =>
        set((s) => {
          const line = s.cart.find((l) => l.key === key);
          if (!line) return s;
          if (qty > 0) return { cart: s.cart.map((l) => (l.key === key ? { ...l, qty: line.rewardId ? 1 : qty } : l)) };
          // removing a redeemed reward refunds its points / free sub
          const reward = REWARDS.find((r) => r.id === line.rewardId);
          return {
            cart: s.cart.filter((l) => l.key !== key),
            points: s.points + (reward?.cost ?? 0),
            freeSubs: s.freeSubs + (line.rewardId === 'stamp' ? 1 : 0),
          };
        }),
      redeem: (rewardId) => {
        const r = REWARDS.find((x) => x.id === rewardId);
        if (!r || get().points < r.cost) return false;
        const line: CartLine =
          r.grants.kind === 'item'
            ? { key: uid(), itemId: r.grants.itemId, build: null, qty: 1, unitPrice: ITEM[r.grants.itemId].price, rewardId }
            : { key: uid(), itemId: 'addon', build: null, qty: 1, unitPrice: r.grants.value, rewardId, note: r.grants.label };
        set((s) => ({ points: s.points - r.cost, cart: [...s.cart, line] }));
        return true;
      },
      claimFreeSub: (itemId) => {
        if (get().freeSubs < 1) return false;
        set((s) => ({
          freeSubs: s.freeSubs - 1,
          cart: [...s.cart, { key: uid(), itemId, build: null, qty: 1, unitPrice: ITEM[itemId].price, rewardId: 'stamp' }],
        }));
        return true;
      },
      toggleFav: (id) =>
        set((s) => ({ favourites: s.favourites.includes(id) ? s.favourites.filter((f) => f !== id) : [...s.favourites, id] })),
      claimChallenge: (id) => {
        const c = CHALLENGES.find((x) => x.id === id);
        const s = get();
        if (!c || s.claimedChallenges.includes(id) || c.measure(s.orders) < c.target) return;
        set({ claimedChallenges: [...s.claimedChallenges, id], points: s.points + c.bonus, lifetime: s.lifetime + c.bonus });
      },
      placeOrder: (pickup) => {
        const s = get();
        if (!s.cart.length) return null;
        const total = cartTotal(s.cart);
        // guests can order freely (no forced sign-up, App Store 5.1.1) but only members collect
        const member = !!s.profile;
        const earned = member ? pointsFor(total, s.lifetime) : 0;
        const stampsEarned = member
          ? s.cart.filter((l) => !l.rewardId && (l.itemId.startsWith('sw-') || l.itemId.startsWith('sl-'))).reduce((n, l) => n + l.qty, 0)
          : 0;
        const allStamps = s.stamps + stampsEarned;
        const order: Order = {
          id: 'YW-' + Math.floor(1000 + Math.random() * 9000),
          createdAt: Date.now(),
          lines: s.cart,
          total,
          pointsEarned: earned,
          pointsSpent: s.cart.reduce((n, l) => n + (REWARDS.find((r) => r.id === l.rewardId)?.cost ?? 0), 0),
          stampsEarned,
          pickup,
          status: 'received',
        };
        set({
          cart: [],
          orders: [order, ...s.orders].slice(0, 50),
          points: s.points + earned,
          lifetime: s.lifetime + earned,
          stamps: allStamps % STAMPS_FOR_FREE,
          freeSubs: s.freeSubs + Math.floor(allStamps / STAMPS_FOR_FREE),
        });
        return order;
      },
      advanceOrder: (id) =>
        set((s) => ({
          orders: s.orders.map((o) => {
            if (o.id !== id) return o;
            const flow: Order['status'][] = ['received', 'preparing', 'ready', 'collected'];
            return { ...o, status: flow[Math.min(flow.indexOf(o.status) + 1, flow.length - 1)] };
          }),
        })),
    }),
    {
      name: 'yourway-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ profile, points, lifetime, stamps, freeSubs, favourites, claimedChallenges, cart, orders }) => ({
        profile, points, lifetime, stamps, freeSubs, favourites, claimedChallenges, cart, orders,
      }),
    },
  ),
);
