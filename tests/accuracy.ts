import { expect, it } from 'vitest'
import { dayMacros, missedTargets } from '../src/domain/nutrition.ts'
import type { Goal } from '../src/domain/schemas.ts'
import { bodies, diets, make } from './helpers.ts'

/** One file per goal calls this, so the three slow sweeps run side by side. */
export const accuracyTest = (goal: Goal) =>
  it(`hits the targets across bodies, activity levels and diets: ${goal}`, { timeout: 60_000 }, () => {
    let days = 0
    const misses: string[] = []
    for (const { sex, scan } of bodies)
      for (const activity of ['sedentary', 'moderate', 'high'] as const)
        for (const diet of diets) {
          const plan = make({ sex, goal, activity, ...diet }, scan)
          for (const d of plan.days) {
            days++
            const missed = missedTargets(dayMacros(d), plan.target)
            if (missed.length) misses.push(`${sex} ${scan.weightKg}kg ${activity} ${JSON.stringify(diet)}: ${missed}`)
          }
        }
    console.log(`${goal}: ${misses.length} of ${days} days miss a target`)
    expect(misses.length / days, misses.join('\n')).toBeLessThan(0.01)
  })
