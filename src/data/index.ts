import type { Food, Recipe } from '../domain/schemas.ts'
import foodsJson from './foods.json' with { type: 'json' }
import { recipes } from './recipes.ts'

export const foods = foodsJson as Food[]
export { recipes }

const foodById = new Map(foods.map((f) => [f.id, f]))
const recipeById = new Map(recipes.map((r) => [r.id, r]))

export const hasFood = (id: string) => foodById.has(id)
export const hasRecipe = (id: string) => recipeById.has(id)

export function food(id: string): Food {
  const f = foodById.get(id)
  if (!f) throw new Error(`Unknown food: ${id}`)
  return f
}

export function recipe(id: string): Recipe {
  const r = recipeById.get(id)
  if (!r) throw new Error(`Unknown recipe: ${id}`)
  return r
}
