<div align="center">

<img src="public/icon.svg" width="88" alt="">

# Tabaqi · طبقي

**Turn an InBody result into a week of meals.**

[**Open the app**](https://abdoomar01.github.io/tabaqi/) · [Android](#android) · [For developers](#for-developers)

<img src="docs/screenshots/desktop.png" width="860" alt="A day of meals with ingredients in grams, next to calorie and macro targets">

</div>

Type in the numbers from an InBody sheet and Tabaqi ("my plate" in Arabic) works out your daily targets, builds a 7-day meal plan that meets them, and writes the shopping list. It works in English and Arabic, on the web and Android. There is no account, and your data never leaves your device.

## What it does

| InBody entry | Weekly plan | Shopping list | Arabic |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/inbody.png" width="200" alt="InBody entry form"> | <img src="docs/screenshots/plan-dark.png" width="200" alt="Weekly plan in dark mode"> | <img src="docs/screenshots/shopping.png" width="200" alt="Shopping list grouped by type of food"> | <img src="docs/screenshots/plan-arabic.png" width="200" alt="Weekly plan in Arabic, laid out right to left"> |

- **Only weight and body fat % are required.** Add the rest of the sheet if you have it. Numbers that don't fit together are questioned before they are saved.
- **Three goals:** lose fat, maintain or gain muscle.
- **Your food rules:** nine allergies, foods you dislike, vegetarian, and three to five meals a day.
- **Ramadan mode:** iftar, an evening snack and suhoor.
- **69 dishes,** Middle Eastern and international, in grams and household measures. Swap any dish you don't fancy.
- **History:** see what changed since your last InBody test.
- **Works offline,** in light and dark mode.

## Use it

### Web

Open **[abdoomar01.github.io/tabaqi](https://abdoomar01.github.io/tabaqi/)**. After the first visit it works without internet. To keep it like an app, choose "Add to Home screen" or "Install" in your browser's menu.

### Android

There is no Play Store release yet. Test builds come from GitHub:

1. Sign in to GitHub, open the latest successful [CI run on `main`](https://github.com/abdoOmar01/tabaqi/actions/workflows/ci.yml?query=branch%3Amain) and download `tabaqi-apk`.
2. Unzip it and open the APK on your phone. Allow installing from that source when asked.

New builds install over old ones and keep your data.

### Your data

Everything is stored on the device, so the web and Android versions don't share data, and clearing your browser's data erases it. Use **Profile → Save backup file** to keep a copy or move to another device.

## How targets are worked out

| | |
|---|---|
| **Resting calories** | BMR from the sheet, or 370 + 21.6 × fat-free mass in kg (Katch-McArdle) |
| **Daily calories** | Resting × 1.2 to 1.725 for activity, then −20% to lose fat or +10% to gain muscle. Never below 1,200 (women) or 1,500 (men). |
| **Protein** | 2.0 to 2.4 g per kg of fat-free mass, depending on the goal |
| **Fat and carbs** | Fat is about 28% of calories. Carbs are the rest. |

A day counts as on target within 5% for calories, 10% for protein and 15% for carbs and fat. If your food choices make that impossible, the app says which target is missed.

## Safety

**This is general guidance, not medical advice.** No dietitian has reviewed it yet.

- It makes no plan for under-18s, pregnancy or breastfeeding, kidney disease, medication that lowers blood sugar, or eating disorders.
- It offers no fat loss to people who are underweight or already very lean.
- If you have an allergy, always check product labels too.

## For developers

React, TypeScript and Vite, wrapped for Android with Capacitor. There is no server. Needs Node 24.

```sh
npm install
npm run dev          # development
npm run build        # static site in dist/, works in any folder of any HTTPS host
npm test             # targets, safety rules, planner, data
npm run e2e          # browser tests (first time: npx playwright install chromium)
npm run screenshots  # retake the pictures above
```

| Where | What |
|---|---|
| `src/domain/targets.ts` | Calories and macros. Every constant is in `RULES`. |
| `src/domain/safety.ts` | When no plan, or no fat loss, is offered |
| `src/domain/planner.ts` | Picks dishes and sizes portions to hit the targets |
| `src/data/recipes.ts` | Dishes in both languages |
| `scripts/food-list.ts` | Foods, allergens and the USDA entry each one uses |
| `src/storage/` | Saved data and backup files |

**Add a dish** in `src/data/recipes.ts`. If it needs a new food, add that to `scripts/food-list.ts` and run `npm run foods`. `npm test` checks names, amounts and allergens.

**Publishing:** every push to `main` that passes the tests goes live on GitHub Pages.

**Build the APK yourself** with the Android SDK and JDK 21:

```sh
npm run android:sync
cd android && ./gradlew assembleDebug
```

Test APKs are signed with `android/app/test-key.keystore`, a public key kept here so each build installs over the last. A Play Store release needs its own private key; never commit that one.

## Credits

Nutrition values come from USDA FoodData Central (SR Legacy, public domain), taken from the [TempoLife](https://tempolife.app) food dataset, CC BY 4.0. Font: IBM Plex Sans Arabic, OFL.

InBody is a trademark of its owner. Tabaqi is not affiliated with or endorsed by InBody.
