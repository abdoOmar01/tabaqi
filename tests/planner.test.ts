import { describe, expect, it } from 'vitest'
import { food, recipe } from '../src/data/index.ts'
import { dayMacros, missedTargets } from '../src/domain/nutrition.ts'
import { buildPlan, isBlocked, swapDish } from '../src/domain/planner.ts'
import { ALLERGENS, type Plan } from '../src/domain/schemas.ts'
import { computeTargets } from '../src/domain/targets.ts'
import { base, bodies, diets, make } from './helpers.ts'

const foodsIn = (plan: Plan) => plan.days.flatMap((d) => d.meals.flatMap((m) => m.dishes.flatMap((x) => x.portions.map((p) => p.food))))

describe('planner rules', () => {
  it('never serves an excluded food, even after swaps', { timeout: 30_000 }, () => {
    for (const vegetarian of [false, true])
      for (const ramadan of [false, true])
        for (const a of ALLERGENS) {
          const p = { vegetarian, ramadan, allergies: [a], dislikes: ['tomato', 'rice'] }
          let plan = make(p)
          for (let i = 0; i < 4; i++) plan = swapDish(plan, { ...base, ...p }, { day: 0, meal: i % 3, dish: 0 }) ?? plan
          expect(foodsIn(plan).filter((id) => isBlocked(food(id), { ...base, ...p }))).toEqual([])
        }
  })
  it('is repeatable for a seed and different across seeds', () => {
    expect(make({}, undefined, 7)).toEqual(make({}, undefined, 7))
    expect(make({}, undefined, 7)).not.toEqual(make({}, undefined, 8))
  })
  it('keeps the week varied', { timeout: 30_000 }, () => {
    for (const diet of diets)
      for (const seed of [1, 2, 3]) {
        const plan = make(diet, undefined, seed)
        const count = new Map<string, number>()
        for (const d of plan.days) {
          const ids = d.meals.flatMap((m) => m.dishes.map((x) => x.recipe))
          expect(new Set(ids).size).toBe(ids.length)
          for (const id of ids) if (recipe(id).kind === 'main') count.set(id, (count.get(id) ?? 0) + 1)
        }
        expect(Math.max(...count.values())).toBeLessThanOrEqual(diet.vegetarian ? 3 : 2)
      }
  })
  it('Ramadan days start with dates at iftar and end with suhoor', () => {
    for (const d of make({ ramadan: true }).days) {
      expect(d.meals.map((m) => m.slot)).toEqual(['iftar', 'eveningSnack', 'suhoor'])
      expect(d.meals[0]!.dishes[0]!.portions.map((p) => p.food)).toContain('dates')
    }
    // Without dates there is no starter, but the day still adds up.
    const noDates = make({ ramadan: true, dislikes: ['dates'] })
    for (const d of noDates.days) expect(missedTargets(dayMacros(d), noDates.target)).toEqual([])
  })
  it('swapping changes only that dish and cycles through alternatives', () => {
    const plan = make({})
    let p = plan
    const seen = new Set([plan.days[2]!.meals[1]!.dishes[0]!.recipe])
    for (let i = 0; i < 10; i++) {
      p = swapDish(p, base, { day: 2, meal: 1, dish: 0 })!
      seen.add(p.days[2]!.meals[1]!.dishes[0]!.recipe)
    }
    expect(seen.size).toBe(11)
    const rest = structuredClone(p)
    rest.days[2]!.meals[1]!.dishes[0] = plan.days[2]!.meals[1]!.dishes[0]!
    expect(rest).toEqual(plan)
  })
  it('says so when nothing is left to cook', () => {
    const profile = { ...base, vegetarian: true, allergies: [...ALLERGENS], dislikes: ['lentils', 'chickpeas', 'potato'] }
    const scan = bodies[0]!.scan
    expect(buildPlan(profile, scan, computeTargets(profile, scan), 1)).toEqual({ ok: false, reason: 'noDishes' })
  })
})
