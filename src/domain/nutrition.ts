import { food } from '../data/index.ts'
import type { Day, Dish, Macros } from './schemas.ts'

export const MACRO_KEYS = ['kcal', 'protein', 'carbs', 'fat', 'fibre'] as const satisfies (keyof Macros)[]

export const zero = (): Macros => ({ kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 })

export function sum(list: Macros[]): Macros {
  const total = zero()
  for (const m of list) for (const k of MACRO_KEYS) total[k] += m[k]
  return total
}

export function foodMacros(id: string, g: number): Macros {
  const f = food(id)
  const x = g / 100
  return { kcal: f.kcal * x, protein: f.protein * x, carbs: f.carbs * x, fat: f.fat * x, fibre: f.fibre * x }
}

export const dishMacros = (dish: Pick<Dish, 'portions'>) => sum(dish.portions.map((p) => foodMacros(p.food, p.g)))
export const dayMacros = (day: Day) => sum(day.meals.flatMap((m) => m.dishes.map(dishMacros)))

/** How far a day may drift from the target before the app says so. */
export const TOLERANCE = { kcal: 0.05, protein: 0.1, carbs: 0.15, fat: 0.15 } as const
export type TrackedMacro = keyof typeof TOLERANCE

export function missedTargets(actual: Macros, target: Macros): TrackedMacro[] {
  return (Object.keys(TOLERANCE) as TrackedMacro[]).filter((k) => Math.abs(actual[k] - target[k]) > target[k] * TOLERANCE[k])
}
