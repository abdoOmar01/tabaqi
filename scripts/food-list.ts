import type { Allergen, Food, FoodGroup, Role, UnitName } from '../src/domain/schemas.ts'

type Entry = Omit<Food, 'kcal' | 'protein' | 'carbs' | 'fat' | 'fibre'> & { pickKcal?: number }
type Extra = Partial<Pick<Entry, 'state' | 'animal' | 'buyFactor' | 'pickKcal'>> & { a?: Allergen[]; u?: [UnitName, number] }

const f = (id: string, en: string, ar: string, group: FoodGroup, role: Role, step: number, usda: string, x: Extra = {}): Entry => {
  const { a = [], u, ...rest } = x
  return { id, name: { en, ar }, group, role, step, allergens: a, ...(u && { unit: { name: u[0], g: u[1] } }), ...rest, usda }
}

const meat = { state: 'cooked', animal: true, buyFactor: 1.35 } as const
const fish = { state: 'cooked', animal: true, buyFactor: 1.25, a: ['fish'] as Allergen[] } as const

export const foodList: Entry[] = [
  // Meat, fish, eggs, tofu
  f('chicken-breast', 'Chicken breast', 'صدر دجاج', 'protein', 'protein', 10, 'Chicken, breast, meat only, cooked, roasted', meat),
  f('chicken-thigh', 'Chicken thigh, skinless', 'ورك دجاج منزوع الجلد', 'protein', 'protein', 10, 'Chicken, thigh, meat only, cooked, roasted', meat),
  f('turkey-breast', 'Turkey breast', 'صدر ديك رومي', 'protein', 'protein', 10, 'Turkey, whole, breast, meat only, cooked', meat),
  f('beef-mince', 'Lean minced beef (5% fat)', 'لحم بقري مفروم قليل الدهن (5%)', 'protein', 'protein', 10, 'Beef, ground, 95% lean meat / 5% fat, loaf, cooked', meat),
  f('beef-stew', 'Lean stewing beef', 'لحم بقري مكعبات قليل الدهن', 'protein', 'protein', 10, 'Beef, chuck for stew, cooked, braised', { ...meat, buyFactor: 1.5, pickKcal: 191 }),
  f('beef-steak', 'Sirloin steak, trimmed', 'ستيك بقري منزوع الدهن', 'protein', 'protein', 10, 'Beef, top sirloin, steak, cooked, broiled', { ...meat, pickKcal: 183 }),
  f('lamb-cubes', 'Lean lamb cubes', 'لحم ضأن مكعبات قليل الدهن', 'protein', 'protein', 10, 'Lamb, cubed for stew or kabob (leg and shoulder), cooked, broiled', meat),
  f('salmon', 'Salmon', 'سلمون', 'protein', 'protein', 10, 'Fish, salmon, Atlantic, farmed, cooked', fish),
  f('tilapia', 'Tilapia', 'سمك بلطي', 'protein', 'protein', 10, 'Fish, tilapia, cooked, dry heat', fish),
  f('sea-bass', 'Sea bass', 'سمك قاروص', 'protein', 'protein', 10, 'Fish, sea bass, mixed species, cooked, dry heat', fish),
  f('tuna', 'Tuna in water, drained', 'تونة بالماء، مصفاة', 'protein', 'protein', 10, 'Fish, tuna, light, canned in water, drained solids', { state: 'canned', animal: true, a: ['fish'] }),
  f('sardines', 'Sardines, drained', 'سردين مصفى', 'protein', 'protein', 10, 'Fish, sardine, Atlantic, canned in oil, drained solids with bone', { state: 'canned', animal: true, a: ['fish'] }),
  f('shrimp', 'Shrimp', 'روبيان (جمبري)', 'protein', 'protein', 10, 'Crustaceans, shrimp, cooked', { state: 'cooked', animal: true, buyFactor: 1.3, a: ['shellfish'] }),
  f('egg', 'Egg', 'بيض', 'protein', 'protein', 50, 'Egg, whole, raw, fresh', { a: ['eggs'], u: ['piece', 50] }),
  f('egg-white', 'Egg white', 'بياض بيض', 'protein', 'protein', 33, 'Egg, white, raw, fresh', { a: ['eggs'], u: ['piece', 33] }),
  f('tofu', 'Firm tofu', 'توفو متماسك', 'protein', 'protein', 10, 'Tofu, extra firm, prepared with nigari', { a: ['soy'] }),
  f('edamame', 'Edamame beans, shelled', 'فول الصويا الأخضر المقشر', 'legumes', 'protein', 10, 'Edamame, frozen, prepared', { state: 'cooked', a: ['soy'], u: ['cup', 155] }),

  // Dairy
  f('greek-yogurt', 'Greek yogurt, low-fat', 'زبادي يوناني قليل الدسم', 'dairy', 'protein', 10, 'Yogurt, Greek, plain, lowfat', { a: ['dairy'], u: ['cup', 245] }),
  f('yogurt', 'Yogurt, low-fat', 'زبادي قليل الدسم', 'dairy', 'protein', 10, 'Yogurt, plain, low fat', { a: ['dairy'], u: ['cup', 245] }),
  f('milk', 'Milk, low-fat', 'حليب قليل الدسم', 'dairy', 'protein', 20, 'Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D', { a: ['dairy'], u: ['cup', 244] }),
  f('cottage-cheese', 'Cottage cheese, low-fat', 'جبن قريش', 'dairy', 'protein', 10, 'Cheese, cottage, lowfat, 1% milkfat', { a: ['dairy'], u: ['cup', 226] }),
  f('feta', 'Feta cheese', 'جبن فيتا', 'dairy', 'fat', 5, 'Cheese, feta', { a: ['dairy'] }),
  f('mozzarella', 'Mozzarella, part-skim', 'موزاريلا قليلة الدسم', 'dairy', 'protein', 5, 'Cheese, mozzarella, part skim milk', { a: ['dairy'] }),

  // Legumes
  f('lentils', 'Lentils', 'عدس', 'legumes', 'carb', 10, 'Lentils, mature seeds, cooked, boiled, without salt', { state: 'cooked', buyFactor: 0.4, u: ['cup', 198] }),
  f('chickpeas', 'Chickpeas', 'حمص حب', 'legumes', 'carb', 10, 'Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled', { state: 'cooked', buyFactor: 0.42, u: ['cup', 164] }),
  f('fava', 'Fava beans (ful)', 'فول مدمس', 'legumes', 'carb', 10, 'Broadbeans (fava beans), mature seeds, cooked, boiled, without salt', { state: 'cooked', buyFactor: 0.4, u: ['cup', 170] }),
  f('kidney-beans', 'Red kidney beans', 'فاصوليا حمراء', 'legumes', 'carb', 10, 'Beans, kidney, red, mature seeds, cooked', { state: 'cooked', buyFactor: 0.42, u: ['cup', 177] }),
  f('white-beans', 'White beans', 'فاصوليا بيضاء', 'legumes', 'carb', 10, 'Beans, white, mature seeds, cooked, boiled', { state: 'cooked', buyFactor: 0.42, u: ['cup', 179] }),
  f('black-beans', 'Black beans', 'فاصوليا سوداء', 'legumes', 'carb', 10, 'Beans, black, mature seeds, cooked, boiled', { state: 'cooked', buyFactor: 0.42, u: ['cup', 172] }),
  f('hummus', 'Hummus', 'حمص بالطحينة', 'legumes', 'fat', 10, 'Hummus, home prepared', { a: ['sesame'], u: ['tbsp', 15] }),
  f('peas', 'Green peas', 'بازلاء', 'vegetables', 'carb', 10, 'Peas, green, cooked, boiled, drained', { state: 'cooked', u: ['cup', 160] }),

  // Grains and starches
  f('rice', 'White rice', 'أرز أبيض', 'grains', 'carb', 10, 'Rice, white, long-grain, cooked', { state: 'cooked', buyFactor: 0.35, u: ['cup', 158] }),
  f('brown-rice', 'Brown rice', 'أرز بني', 'grains', 'carb', 10, 'Rice, brown, long-grain, cooked', { state: 'cooked', buyFactor: 0.36, u: ['cup', 195] }),
  f('bulgur', 'Bulgur', 'برغل', 'grains', 'carb', 10, 'Bulgur, cooked', { state: 'cooked', buyFactor: 0.28, a: ['gluten'], u: ['cup', 182] }),
  f('couscous', 'Couscous', 'كسكس', 'grains', 'carb', 10, 'Couscous, cooked', { state: 'cooked', buyFactor: 0.37, a: ['gluten'], u: ['cup', 157] }),
  f('quinoa', 'Quinoa', 'كينوا', 'grains', 'carb', 10, 'Quinoa, cooked', { state: 'cooked', buyFactor: 0.34, u: ['cup', 185] }),
  f('barley', 'Pearl barley', 'شعير لؤلؤي', 'grains', 'carb', 10, 'Barley, pearled, cooked', { state: 'cooked', buyFactor: 0.33, a: ['gluten'], u: ['cup', 157] }),
  f('pasta', 'Whole-wheat pasta', 'معكرونة قمح كامل', 'grains', 'carb', 10, 'Pasta, whole-wheat, cooked', { state: 'cooked', buyFactor: 0.45, a: ['gluten'], u: ['cup', 117] }),
  f('rice-noodles', 'Rice noodles', 'نودلز أرز', 'grains', 'carb', 10, 'Rice noodles, cooked', { state: 'cooked', buyFactor: 0.4, u: ['cup', 176] }),
  f('oats', 'Rolled oats', 'شوفان', 'grains', 'carb', 5, 'Cereals, oats, instant, plain, dry', { state: 'dry', a: ['gluten'], u: ['cup', 80] }),
  f('pita', 'Whole-wheat pita bread', 'خبز عربي أسمر', 'grains', 'carb', 16, 'Bread, pita, whole-wheat', { a: ['gluten'], u: ['loaf', 64] }),
  f('toast', 'Whole-wheat bread', 'خبز توست أسمر', 'grains', 'carb', 16, 'Bread, whole-wheat', { a: ['gluten'], u: ['slice', 32], pickKcal: 252 }),
  f('corn-tortilla', 'Corn tortilla', 'تورتيلا الذرة', 'grains', 'carb', 13, 'Tortillas, ready-to-bake or -fry, corn', { u: ['piece', 26] }),
  f('potato', 'Potato', 'بطاطس', 'vegetables', 'carb', 10, 'Potatoes, white, flesh and skin, baked', { state: 'cooked', buyFactor: 1.15 }),
  f('sweet-potato', 'Sweet potato', 'بطاطا حلوة', 'vegetables', 'carb', 10, 'Sweet potato, cooked, baked in skin, flesh, without salt', { state: 'cooked', buyFactor: 1.3 }),
  f('corn', 'Sweetcorn', 'ذرة حلوة', 'vegetables', 'carb', 10, 'Corn, sweet, yellow, cooked, boiled', { state: 'cooked', u: ['cup', 149] }),

  // Vegetables
  f('tomato', 'Tomato', 'طماطم', 'vegetables', 'veg', 10, 'Tomatoes, red, ripe, raw'),
  f('tomato-paste', 'Tomato paste', 'معجون طماطم', 'pantry', 'flavour', 5, 'Tomato products, canned, paste, without salt added', { u: ['tbsp', 16] }),
  f('cucumber', 'Cucumber', 'خيار', 'vegetables', 'veg', 10, 'Cucumber, with peel, raw'),
  f('lettuce', 'Romaine lettuce', 'خس روماني', 'vegetables', 'veg', 10, 'Lettuce, cos or romaine, raw'),
  f('arugula', 'Arugula', 'جرجير', 'vegetables', 'veg', 10, 'Arugula, raw'),
  f('onion', 'Onion', 'بصل', 'vegetables', 'flavour', 10, 'Onions, raw'),
  f('garlic', 'Garlic', 'ثوم', 'vegetables', 'flavour', 3, 'Garlic, raw'),
  f('bell-pepper', 'Bell pepper', 'فلفل رومي', 'vegetables', 'veg', 10, 'Peppers, sweet, red, raw'),
  f('eggplant', 'Eggplant', 'باذنجان', 'vegetables', 'veg', 10, 'Eggplant, raw'),
  f('zucchini', 'Zucchini', 'كوسا', 'vegetables', 'veg', 10, 'Squash, summer, zucchini, raw'),
  f('spinach', 'Spinach', 'سبانخ', 'vegetables', 'veg', 10, 'Spinach, raw'),
  f('okra', 'Okra', 'بامية', 'vegetables', 'veg', 10, 'Okra, raw'),
  f('molokhia', 'Molokhia leaves', 'ملوخية', 'vegetables', 'veg', 10, 'Jute, potherb, raw'),
  f('carrot', 'Carrot', 'جزر', 'vegetables', 'veg', 10, 'Carrots, raw'),
  f('cabbage', 'Cabbage', 'ملفوف (كرنب)', 'vegetables', 'veg', 10, 'Cabbage, raw'),
  f('cauliflower', 'Cauliflower', 'قرنبيط', 'vegetables', 'veg', 10, 'Cauliflower, raw'),
  f('broccoli', 'Broccoli', 'بروكلي', 'vegetables', 'veg', 10, 'Broccoli, raw'),
  f('green-beans', 'Green beans', 'فاصوليا خضراء', 'vegetables', 'veg', 10, 'Beans, snap, green, raw'),
  f('mushrooms', 'Mushrooms', 'فطر (مشروم)', 'vegetables', 'veg', 10, 'Mushrooms, white, raw'),
  f('parsley', 'Parsley', 'بقدونس', 'vegetables', 'flavour', 5, 'Parsley, fresh'),
  f('coriander', 'Fresh coriander', 'كزبرة خضراء', 'vegetables', 'flavour', 5, 'Coriander (cilantro) leaves, raw'),
  f('radish', 'Radish', 'فجل', 'vegetables', 'flavour', 10, 'Radishes, raw'),

  // Fruit
  f('dates', 'Medjool dates', 'تمر مجدول', 'fruit', 'carb', 24, 'Dates, medjool', { u: ['piece', 24] }),
  f('banana', 'Banana', 'موز', 'fruit', 'carb', 59, 'Bananas, raw', { u: ['piece', 118] }),
  f('apple', 'Apple', 'تفاح', 'fruit', 'carb', 91, 'Apples, raw, with skin', { u: ['piece', 182] }),
  f('orange', 'Orange', 'برتقال', 'fruit', 'carb', 131, 'Oranges, raw', { u: ['piece', 131] }),
  f('strawberries', 'Strawberries', 'فراولة', 'fruit', 'carb', 10, 'Strawberries, raw', { u: ['cup', 152] }),
  f('blueberries', 'Blueberries', 'توت أزرق', 'fruit', 'carb', 10, 'Blueberries, raw', { u: ['cup', 148] }),
  f('watermelon', 'Watermelon', 'بطيخ', 'fruit', 'carb', 20, 'Watermelon, raw', { u: ['cup', 152] }),
  f('mango', 'Mango', 'مانجو', 'fruit', 'carb', 10, 'Mangos, raw', { u: ['cup', 165] }),
  f('pomegranate', 'Pomegranate seeds', 'حب رمان', 'fruit', 'carb', 10, 'Pomegranates, raw'),
  f('dried-apricots', 'Dried apricots', 'مشمش مجفف', 'fruit', 'carb', 7, 'Apricots, dried, sulfured, uncooked', { u: ['piece', 7] }),
  f('raisins', 'Raisins', 'زبيب', 'fruit', 'flavour', 5, 'Raisins, dark, seedless', { u: ['tbsp', 9] }),
  f('avocado', 'Avocado', 'أفوكادو', 'fruit', 'fat', 10, 'Avocados, raw'),
  f('olives', 'Black olives', 'زيتون أسود', 'pantry', 'fat', 5, 'Olives, ripe, canned (small-extra large)'),
  f('lemon-juice', 'Lemon juice', 'عصير ليمون', 'fruit', 'flavour', 5, 'Lemon juice, raw', { u: ['tbsp', 15] }),

  // Nuts, seeds, fats, pantry
  f('olive-oil', 'Olive oil', 'زيت زيتون', 'pantry', 'fat', 2.25, 'Oil, olive, salad or cooking', { u: ['tsp', 4.5] }),
  f('tahini', 'Tahini', 'طحينة', 'pantry', 'fat', 5, 'Seeds, sesame butter, tahini, from roasted and toasted kernels (most common type)', { a: ['sesame'], u: ['tbsp', 15] }),
  f('peanut-butter', 'Peanut butter', 'زبدة فول سوداني', 'pantry', 'fat', 4, 'Peanut butter, smooth style, with salt', { a: ['peanuts'], u: ['tbsp', 16] }),
  f('almonds', 'Almonds', 'لوز', 'nuts', 'fat', 5, 'Nuts, almonds', { a: ['nuts'] }),
  f('walnuts', 'Walnuts', 'جوز (عين الجمل)', 'nuts', 'fat', 5, 'Nuts, walnuts, english', { a: ['nuts'] }),
  f('pistachios', 'Pistachios', 'فستق', 'nuts', 'fat', 5, 'Nuts, pistachio nuts, raw', { a: ['nuts'] }),
  f('pumpkin-seeds', 'Pumpkin seeds', 'بذور اليقطين (لب أبيض)', 'nuts', 'fat', 5, 'Seeds, pumpkin and squash seed kernels, dried'),
  f('chia', 'Chia seeds', 'بذور الشيا', 'nuts', 'fat', 5, 'Seeds, chia seeds, dried'),
  f('honey', 'Honey', 'عسل', 'pantry', 'flavour', 7, 'Honey', { u: ['tsp', 7] }),
]
