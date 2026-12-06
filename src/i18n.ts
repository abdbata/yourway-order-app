// English / Arabic strings + the language store. Arabic switches the whole layout to RTL
// instantly (root `direction` style), no app restart needed.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Lang = 'en' | 'ar';

const deviceLang = (): Lang => {
  try {
    return getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
};

export const useLang = create<{ lang: Lang; setLang: (l: Lang) => void }>()(
  persist((set) => ({ lang: deviceLang(), setLang: (lang) => set({ lang }) }), {
    name: 'yourway-lang',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

const S = {
  // tabs
  home: ['Home', 'الرئيسية'],
  menu: ['Menu', 'المنيو'],
  rewards: ['Rewards', 'المكافآت'],
  account: ['Account', 'حسابي'],
  basketOpen: ['Open basket, {n} items', 'افتح السلة، {n} أصناف'],
  // home
  hi: ['Hi {name} 👋', 'أهلاً {name} 👋'],
  tagline: ['Build it Your Way', 'اطلبها على طريقتك'],
  yourPoints: ['Your points', 'نقاطك'],
  ptsTo: ['{n} pts to {tier}', '{n} نقطة للوصول إلى {tier}'],
  topTier: ['Top tier reached 🏆', 'وصلت لأعلى مستوى 🏆'],
  stampTitle: ['Stamp card · buy {n}, the next is free', 'بطاقة الأختام · اشترِ {n} والتالي مجاناً'],
  freeSubs: ['🎉 You have {n} free sandwich(es)!', '🎉 عندك {n} ساندويش مجاني!'],
  order: ['Order', 'طلب'],
  stReceived: ['Order received', 'تم استلام الطلب'],
  stPreparing: ['Being made fresh…', 'عم نحضّره طازة…'],
  stReady: ['Ready for pickup! 🎉', 'جاهز للاستلام! 🎉'],
  stCollected: ['Enjoy! 😋', 'صحتين! 😋'],
  buildOwn: ['Build your own sub', 'اعمل ساندويشك بنفسك'],
  buildOwnSub: ['Watch it stack up, layer by layer', 'شوفه يتركّب طبقة طبقة'],
  start: ['Start', 'ابدأ'],
  orderAgain: ['Order again', 'اطلب مرة ثانية'],
  reorder: ['Reorder', 'إعادة الطلب'],
  proteinPicks: ['💪 Protein picks', '💪 الأغنى بالبروتين'],
  sandwich9: ['Sandwich 9"', 'ساندويش 9 إنش'],
  salad: ['Salad', 'سلطة'],
  proteinG: ['{n}g protein', '{n} غ بروتين'],
  // menu
  sandwiches: ['Sandwiches', 'ساندويشات'],
  salads: ['Salads', 'سلطات'],
  toasties: ['Toasties', 'توستز'],
  saved: ['♥ Saved', '♥ المفضلة'],
  savedEmpty: ['Tap ♥ on anything to save it here.', 'اضغط ♥ على أي صنف ليظهر هون.'],
  kcalProtein: ['{k} kcal · {p}g protein', '{k} سعرة · {p} غ بروتين'],
  proteinPacked: ['PROTEIN PACKED', 'غني بالبروتين'],
  leanProtein: ['LEAN PROTEIN', 'بروتين عالي'],
  save: ['Save', 'حفظ'],
  unsave: ['Remove from saved', 'إزالة من المفضلة'],
  // builder
  saladBowl: ['Salad bowl · drag to spin it 👆', 'صحن سلطة · اسحب لتلفّه 👆'],
  subDrag: ['9" sub · drag to spin it 👆', 'ساندويش 9 إنش · اسحب لتلفّه 👆'],
  closeBuilder: ['Close builder', 'إغلاق'],
  kcal: ['kcal', 'سعرة'],
  protein: ['protein', 'بروتين'],
  price: ['price', 'السعر'],
  bread: ['Bread', 'الخبز'],
  cheese: ['Cheese', 'الجبنة'],
  veggies: ['Veggies', 'الخضار'],
  sauces: ['Sauces', 'الصوصات'],
  extras: ['Extras', 'إضافات'],
  toasted: ['🔥 Toasted', '🔥 محمّص'],
  noCheese: ['No cheese', 'بدون جبنة'],
  pickUpTo: ['Pick up to {max} ({n}/{max})', 'اختار لحد {max} ({n}/{max})'],
  combo: ['🍟🥤 Make it a combo', '🍟🥤 خليها وجبة'],
  comboSub: ['Fries + drink for {p} more', 'بطاطا + مشروب بـ {p} زيادة'],
  next: ['Next step', 'الخطوة التالية'],
  add: ['Add · {p}', 'أضف · {p}'],
  freeHint: ['You have a free sandwich — use it in the basket 🎉', 'عندك ساندويش مجاني — استخدمه بالسلة 🎉'],
  preview: ['Preview of your {name}', 'معاينة {name}'],
  // cart
  basket: ['Your basket', 'سلتك'],
  closeBasket: ['Close basket', 'إغلاق السلة'],
  basketEmpty: ['Your basket is empty. Go build something tasty 🥖', 'السلة فاضية. يلا اعمل إشي طيب 🥖'],
  stampFree: ['STAMP CARD · FREE', 'بطاقة الأختام · مجاني'],
  rewardFree: ['REWARD · FREE', 'مكافأة · مجاني'],
  removeReward: ['Remove reward and refund points', 'إزالة المكافأة وإرجاع النقاط'],
  stampDone: ['🎉 Stamp card complete — {n} free sandwich(es)', '🎉 كملت بطاقة الأختام — {n} ساندويش مجاني'],
  addFreeSub: ['Add a free Roasted Chicken', 'أضف دجاج مشوي مجاناً'],
  howWant: ['How do you want it?', 'كيف بدك ياها؟'],
  pickup: ['🛍️ Pickup', '🛍️ استلام'],
  dineIn: ['🍽️ Dine-in', '🍽️ بالمطعم'],
  subtotal: ['Subtotal', 'المجموع'],
  payCounter: ['Pay at the counter', 'الدفع عند الكاشير'],
  cashCard: ['Cash / Card', 'كاش / بطاقة'],
  willEarn: ['Points you will earn', 'النقاط اللي رح تكسبها'],
  signToEarn: ['Sign up to earn', 'سجّل لتكسب'],
  pts: ['pts', 'نقطة'],
  placeOrder: ['Place order · {p}', 'اطلب · {p}'],
  decrease: ['Decrease {x}', 'إنقاص {x}'],
  increase: ['Increase {x}', 'زيادة {x}'],
  // order
  orderInfoPickup: ['Pickup · {p} · pay at the counter', 'استلام · {p} · الدفع عند الكاشير'],
  orderInfoDine: ['Dine-in · {p} · pay at the counter', 'بالمطعم · {p} · الدفع عند الكاشير'],
  plusPoints: ['+{n} points', '+{n} نقطة'],
  plusStamps: ['+{n} stamp(s) on your card', '+{n} ختم على بطاقتك'],
  showCounter: ['Show this at the counter', 'فرجي هاد للكاشير'],
  collected: ["I've collected it", 'استلمت الطلب'],
  backHome: ['Back to home', 'رجوع للرئيسية'],
  // rewards
  club: ['YOUR WAY CLUB · {tier}', 'نادي يور واي · {tier}'],
  pointsPer: ['points · {n} pts per JD', 'نقطة · {n} نقاط لكل دينار'],
  toTier: ['{n} to {tier}', '{n} للوصول إلى {tier}'],
  goldMember: ['Gold member 🏆', 'عضو ذهبي 🏆'],
  memberQr: ['Member QR code, scan at the counter', 'رمز العضوية، امسحه عند الكاشير'],
  joinTitle: ['Join free · get 100 points now', 'سجّل مجاناً · خذ 100 نقطة هلأ'],
  joinSub: ['Earn on every order and unlock free food.', 'اكسب مع كل طلب وافتح أكل مجاني.'],
  joinClub: ['Join Your Way Club', 'انضم لنادي يور واي'],
  stampCard: ['Stamp card', 'بطاقة الأختام'],
  stampExplain: ['Every sandwich or salad = 1 stamp. {n} stamps = a free sandwich.', 'كل ساندويش أو سلطة = ختم. {n} أختام = ساندويش مجاني.'],
  spend: ['Spend your points', 'استبدل نقاطك'],
  redeemFor: ['Redeem {x} for {n} points', 'استبدل {x} بـ {n} نقطة'],
  challenges: ['Challenges', 'التحديات'],
  claimed: ['CLAIMED', 'تم الاستلام'],
  claim: ['Claim', 'استلم'],
  tiers: ['Tiers', 'المستويات'],
  ptsPlus: ['{n}+ pts', '{n}+ نقطة'],
  // account
  joinFullTitle: ['Join Your Way Club', 'انضم لنادي يور واي'],
  joinFullSub: ['100 welcome points · stamps · free food. Ordering as a guest is always possible.', '100 نقطة ترحيب · أختام · أكل مجاني. وبتقدر دايماً تطلب كضيف.'],
  yourName: ['Your name', 'اسمك'],
  mobile: ['Mobile number', 'رقم الموبايل'],
  badPhone: ['Enter a Jordanian mobile number (07X…)', 'أدخل رقم موبايل أردني (07X…)'],
  joinBtn: ['Join & get 100 points', 'سجّل وخذ 100 نقطة'],
  consent: [
    'By joining you agree to the Terms and Privacy Policy. We only use your number for your account and order updates — never sold, never used for tracking.',
    'بالتسجيل بتوافق على الشروط وسياسة الخصوصية. رقمك بنستخدمه بس لحسابك وتحديثات طلباتك — ما بنبيعه وما بنستخدمه للتتبع.',
  ],
  memberId: ['Member ID {id}', 'رقم العضوية {id}'],
  history: ['Order history', 'طلباتي السابقة'],
  noOrders: ['No orders yet.', 'ما في طلبات لسا.'],
  branches: ['📍 Branches & opening hours', '📍 الفروع وأوقات الدوام'],
  privacy: ['🔒 Privacy policy', '🔒 سياسة الخصوصية'],
  terms: ['📄 Terms of use', '📄 شروط الاستخدام'],
  deleteAcc: ['🗑️ Delete my account', '🗑️ حذف حسابي'],
  deleteQ: ['Delete account?', 'حذف الحساب؟'],
  deleteMsg: ['Your points, stamps and order history will be permanently deleted.', 'رح تنحذف نقاطك وأختامك وطلباتك نهائياً.'],
  cancel: ['Cancel', 'إلغاء'],
  del: ['Delete', 'حذف'],
  language: ['Language', 'اللغة'],
  version: ['Your Way v{v}', 'يور واي إصدار {v}'],
  combo2: ['Combo: fries + drink', 'وجبة: بطاطا + مشروب'],
  toastedShort: ['toasted', 'محمّص'],
  item: ['item', 'صنف'],
} as const;

export type Key = keyof typeof S;

export const STATUS_KEY = { received: 'stReceived', preparing: 'stPreparing', ready: 'stReady', collected: 'stCollected' } as const satisfies Record<string, Key>;

export function tr(lang: Lang, key: Key, vars?: Record<string, string | number>) {
  let s: string = S[key][lang === 'ar' ? 1 : 0];
  if (vars) for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}

/** Picks the right field from bilingual data ({ en, ar }). */
export const pick = (lang: Lang, o: { en: string; ar: string }) => (lang === 'ar' ? o.ar : o.en);

export const money = (lang: Lang, n: number) => (lang === 'ar' ? `${n.toFixed(2)} د.أ` : `${n.toFixed(2)} JD`);

export function useT() {
  const lang = useLang((s) => s.lang);
  const rtl = lang === 'ar';
  return {
    lang,
    rtl,
    t: (key: Key, vars?: Record<string, string | number>) => tr(lang, key, vars),
    n: (o: { en: string; ar: string }) => pick(lang, o),
    jd: (x: number) => money(lang, x),
    /** arrow that points "forward" in the reading direction */
    fwd: rtl ? '←' : '→',
  };
}
