import { food } from '../data/index.ts'
import { FOOD_GROUPS, type FoodGroup, type Plan } from './schemas.ts'

export interface ShoppingItem {
  food: string
  /** Weight to buy: raw or dry where the plan counts it cooked. */
  g: number
}

export function shoppingList(plan: Plan): { group: FoodGroup; items: ShoppingItem[] }[] {
  const grams = new Map<string, number>()
  for (const d of plan.days)
    for (const m of d.meals)
      for (const x of m.dishes) for (const p of x.portions) grams.set(p.food, (grams.get(p.food) ?? 0) + p.g * (food(p.food).buyFactor ?? 1))
  return FOOD_GROUPS.map((group) => ({
    group,
    items: [...grams].filter(([id]) => food(id).group === group).map(([id, g]) => ({ food: id, g })).sort((a, b) => b.g - a.g),
  })).filter((s) => s.items.length > 0)
}
