# Your Way – Order & Rewards app (iOS + Android)

Expo SDK 58 · React Native 0.88 (New Architecture) · Expo Router · Reanimated 4 · TypeScript.

## Run it

```bash
npm install
npx expo start          # scan the QR with a development build, or press w for the web preview
npx tsc --noEmit        # type-check
npx expo-doctor         # config / dependency check (20/20 passing)
```

## What's inside

| Screen | What it does |
|---|---|
| Home | Points, tier, stamp card, live order tracker, "Build your own", 1-tap reorder, protein picks |
| Menu | Real Your Way menu (31 items, photos, JD prices, 9" nutrition), Sandwiches / Salads / Toasties / Saved |
| Builder | Animated sandwich (or salad bowl) that builds layer by layer: bread → cheese → veggies → sauces → extras. Drag to tilt in 3D, toasted steam, live kcal / protein / price, combo toggle |
| Basket | Quantities, rewards and free stamp-card sandwich, pickup / dine-in, points to earn |
| Order | Status tracker + QR to show at the counter + points burst |
| Rewards | Member card with QR, 10 pts per JD, Bronze/Silver/Gold (x1 / x1.25 / x1.5), rewards catalog, 5+1 stamp card, challenges |
| Account | Join (name + Jordan mobile), history, privacy/terms, **in-app account deletion** |

## Arabic / RTL

- Full Arabic UI with right-to-left layout. Switch with the **EN | عربي** toggle on Home or in Account; it flips instantly (no restart) and is remembered. First launch follows the phone language (`expo-localization`).
- Strings live in `src/i18n.ts` (`useT()` → `t()`, `n()` for bilingual data, `jd()` for prices in JD / د.أ).
- Direction comes from a root `direction` style, so the OS mirroring is turned off (`I18nManager.allowRTL(false)`) to avoid flipping twice. Use `start`/`end` (not `left`/`right`) for new absolute positions.

## Performance choices

- New Architecture + Hermes, React Compiler on (automatic memoisation).
- All animation on the UI thread (Reanimated worklets / layout animations); gestures via RNGH 3.
- Ingredients are vector SVG (no image decoding); menu photos are 480px WebP (~30 KB each) through `expo-image` with caching + recycling.
- FlashList v2 for the menu grid, lazy tabs, zustand selectors so screens only re-render on the slice they use.

## App Store / Google Play checklist

| Requirement | Status |
|---|---|
| Bundle ID / package `jo.yourway.order`, version + build numbers | ✅ `app.json` |
| App icon 1024², Android adaptive + monochrome (themed) icon, splash | ✅ generated from the brand logo |
| iOS Privacy Manifest (data collected, required-reason APIs) | ✅ `ios.privacyManifests` |
| Export compliance (`ITSAppUsesNonExemptEncryption = false`) | ✅ |
| No tracking (no ATT prompt needed), no ads SDKs | ✅ |
| Guest checkout – sign-up not forced (Apple 5.1.1) | ✅ |
| In-app account deletion (Apple 5.1.1(v), Google Play data deletion) | ✅ Account → Delete my account |
| Minimal Android permissions, dangerous ones blocked, backups off | ✅ |
| Android target SDK / edge-to-edge / predictive back | ✅ handled by SDK 58 + `predictiveBackGestureEnabled` |
| 64-bit, AAB for Play, iPad support | ✅ EAS `production` profile |
| Touch targets ≥ 44pt/48dp, screen-reader labels, Dynamic Type (capped 1.6x) | ✅ |
| Privacy policy & terms URLs (store listing + in app) | ⚠️ placeholders `yourway.jo/privacy`, `/terms` – need real pages |
| Store listing: screenshots, description, Data Safety form, age rating | ⚠️ to fill in at submission |

Build & submit: `npx eas-cli@latest build -p all --profile production` then `eas submit` (needs Apple Developer + Google Play accounts).

## Still needed before launch (not built here)

1. **Backend** – orders, accounts and points are stored on the phone only (demo). Production needs an API connected to the POS / kitchen screen, OTP SMS login and server-side points.
2. **Online payment** (optional) – currently "pay at the counter".
3. **Push notifications** for "order ready" (expo-notifications) once the backend exists.
4. Confirm prices of extras (Double Protein 1.00 JD, Extra Cheese 0.35 JD) and the reward values with management.
