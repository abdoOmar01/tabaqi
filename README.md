# Body Plan

Type in the numbers from an InBody sheet and get daily targets, a 7-day meal plan and a shopping list. English and Arabic, on the web and Android.

Everything runs and is stored on the device: no account, no server, no internet needed after the first load.

## Run it

Needs Node 24.

```sh
npm install
npm run dev        # development
npm run build      # static site in dist/, works on any web host over HTTPS
npm test           # targets, safety rules, planner, data
npm run e2e        # browser tests (first time: npx playwright install chromium)
```

## Android

Every push builds an installable test APK: open the run under **Actions** and download `body-plan-apk`. Unzip it, copy the APK to the phone and allow installing from that source.

To build it yourself, with Android Studio or the Android SDK and JDK 21:

```sh
npm run android:sync
cd android && ./gradlew assembleDebug
```

Test APKs are signed with `android/app/test-key.keystore`, a public key kept here so each build installs over the last without losing data. A Play Store release needs its own private key; never commit that one.

## How it works

| Where | What |
|---|---|
| `src/domain/targets.ts` | Calories and macros. Every constant is in `RULES`. |
| `src/domain/safety.ts` | When no plan, or no fat loss, is offered |
| `src/domain/planner.ts` | Picks dishes and sizes portions to hit the targets |
| `src/data/recipes.ts` | Dishes in both languages |
| `scripts/food-list.ts` | Foods, allergens and the USDA entry each one uses |
| `src/storage/` | Saved data and backup files |

**Add a dish:** add it to `src/data/recipes.ts`. If it needs a new food, add that to `scripts/food-list.ts` and run `npm run foods`. `npm test` checks names, amounts and allergens.

**A day is on target** within 5% for calories, 10% for protein and 15% for carbs and fat. When food choices make that impossible, the app says which target is missed.

## Limits

This is general guidance, not medical advice. The app makes no plan for under-18s, pregnancy or breastfeeding, kidney disease, medication that lowers blood sugar, or eating disorders. Have a dietitian review the rules before sharing it widely.

## Credits

Nutrition values come from USDA FoodData Central (SR Legacy, public domain), taken from the [TempoLife](https://tempolife.app) food dataset, CC BY 4.0. Font: IBM Plex Sans Arabic, OFL.
