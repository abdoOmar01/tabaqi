import { buildPlan } from '../src/domain/planner.ts'
import type { InBodyScan, Plan, Profile } from '../src/domain/schemas.ts'
import { computeTargets } from '../src/domain/targets.ts'

export const base: Profile = {
  sex: 'male', age: 30, heightCm: 175, activity: 'light', goal: 'loss', vegetarian: false,
  allergies: [], dislikes: [], ramadan: false, mealsPerDay: 4, conditions: [],
}
export const bodies: { sex: Profile['sex']; scan: InBodyScan }[] = (
  [['female', 52, 26], ['female', 68, 34], ['female', 95, 45], ['male', 65, 14], ['male', 82, 24], ['male', 120, 36]] as const
).map(([sex, weightKg, bodyFatPct]) => ({ sex, scan: { id: 's', date: '2026-01-01', weightKg, bodyFatPct } }))

export const make = (p: Partial<Profile>, scan = bodies[4]!.scan, seed = 1): Plan => {
  const profile = { ...base, ...p }
  const result = buildPlan(profile, scan, computeTargets(profile, scan), seed, 'now')
  if (!result.ok) throw new Error('no plan')
  return result.plan
}
export const diets: Partial<Profile>[] = [{}, { vegetarian: true }, { ramadan: true }, { ramadan: true, vegetarian: true }, { mealsPerDay: 3 }, { mealsPerDay: 5 }]
