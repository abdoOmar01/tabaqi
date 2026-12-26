import { z } from 'zod'

export const ALLERGENS = ['nuts', 'peanuts', 'dairy', 'gluten', 'eggs', 'fish', 'shellfish', 'soy', 'sesame'] as const
export type Allergen = (typeof ALLERGENS)[number]

export const CONDITIONS = ['pregnancy', 'kidney', 'glucoseMedication', 'eatingDisorder'] as const
export type Condition = (typeof CONDITIONS)[number]

export const GOALS = ['loss', 'maintain', 'muscle'] as const
export type Goal = (typeof GOALS)[number]

export const ACTIVITIES = ['sedentary', 'light', 'moderate', 'high'] as const
export type Activity = (typeof ACTIVITIES)[number]

export type Lang = 'en' | 'ar'
export type Text = Record<Lang, string>

/* ---------- User data (stored on the device) ---------- */

/** Accepted values for typed-in numbers; forms and validation both read these. */
export const RANGES = {
  age: [10, 100],
  heightCm: [120, 230],
  weightKg: [30, 300],
  bodyFatPct: [3, 70],
  skeletalMuscleKg: [8, 80],
  bmrKcal: [700, 4000],
  visceralFatLevel: [1, 30],
  bodyWaterL: [12, 120],
  inbodyScore: [0, 120],
} as const satisfies Record<string, readonly [number, number]>
export type NumberField = keyof typeof RANGES
const ranged = (f: NumberField) => z.number().min(RANGES[f][0]).max(RANGES[f][1])

export const profileSchema = z.object({
  sex: z.enum(['male', 'female']),
  age: ranged('age').int(),
  heightCm: ranged('heightCm'),
  activity: z.enum(ACTIVITIES),
  goal: z.enum(GOALS),
  vegetarian: z.boolean(),
  allergies: z.array(z.enum(ALLERGENS)),
  dislikes: z.array(z.string()),
  ramadan: z.boolean(),
  mealsPerDay: z.union([z.literal(3), z.literal(4), z.literal(5)]),
  conditions: z.array(z.enum(CONDITIONS)),
})
export type Profile = z.infer<typeof profileSchema>

/** One InBody result sheet. Only weight and body fat % are needed to build a plan. */
export const scanSchema = z.object({
  id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: ranged('weightKg'),
  bodyFatPct: ranged('bodyFatPct'),
  skeletalMuscleKg: ranged('skeletalMuscleKg').optional(),
  bmrKcal: ranged('bmrKcal').optional(),
  visceralFatLevel: ranged('visceralFatLevel').optional(),
  bodyWaterL: ranged('bodyWaterL').optional(),
  inbodyScore: ranged('inbodyScore').optional(),
})
export type InBodyScan = z.infer<typeof scanSchema>

/* ---------- Food data (shipped with the app) ---------- */

export const FOOD_GROUPS = ['protein', 'dairy', 'legumes', 'grains', 'vegetables', 'fruit', 'nuts', 'pantry'] as const
export type FoodGroup = (typeof FOOD_GROUPS)[number]
export type UnitName = 'cup' | 'tbsp' | 'tsp' | 'piece' | 'slice' | 'loaf'

/** How far the planner may stretch an ingredient. "flavour" amounts stay fixed. */
export type Role = 'protein' | 'carb' | 'fat' | 'veg' | 'flavour'

export interface Food {
  id: string
  name: Text
  group: FoodGroup
  role: Role
  /** What the listed weight refers to. */
  state?: 'cooked' | 'canned' | 'dry'
  allergens: Allergen[]
  /** Meat, poultry, fish or seafood. */
  animal?: boolean
  /** Smallest sensible change in grams. */
  step: number
  unit?: { name: UnitName; g: number }
  /** Raw/dry grams to buy per gram eaten, for the shopping list. */
  buyFactor?: number
  /** Exact USDA SR Legacy food name. */
  usda: string
  /** Per 100 g. */
  kcal: number
  protein: number
  carbs: number
  fat: number
  fibre: number
}

export type DishKind = 'breakfast' | 'main' | 'snack' | 'starter'

export interface Ingredient {
  food: string
  g: number
  /** Can be left out when the person avoids it. */
  optional?: boolean
}

export interface Recipe {
  id: string
  kind: DishKind
  name: Text
  method: Text
  ingredients: Ingredient[]
}

/* ---------- Plan ---------- */

export const macrosSchema = z.object({
  kcal: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  fibre: z.number(),
})
export type Macros = z.infer<typeof macrosSchema>

export const MEAL_SLOTS = ['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner', 'suhoor', 'iftar', 'eveningSnack'] as const
export type MealSlot = (typeof MEAL_SLOTS)[number]

export const dishSchema = z.object({
  recipe: z.string(),
  /** Share of the day's calories this dish aims for. */
  share: z.number(),
  portions: z.array(z.object({ food: z.string(), g: z.number() })),
  /** Dishes already swapped away in this position. */
  skipped: z.array(z.string()),
})
export type Dish = z.infer<typeof dishSchema>

export const daySchema = z.object({
  meals: z.array(z.object({ slot: z.enum(MEAL_SLOTS), dishes: z.array(dishSchema) })),
})
export type Day = z.infer<typeof daySchema>

export const planSchema = z.object({
  createdAt: z.string(),
  scanId: z.string(),
  seed: z.number(),
  target: macrosSchema,
  days: z.array(daySchema),
})
export type Plan = z.infer<typeof planSchema>
