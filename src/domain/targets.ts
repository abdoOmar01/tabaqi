import type { Activity, Goal, InBodyScan, Macros, Profile } from './schemas.ts'

/** Every number the diet maths depends on, in one place. */
export const RULES = {
  /** Katch-McArdle, the formula built on fat-free mass. */
  bmrBase: 370,
  bmrPerKgFfm: 21.6,
  activity: { sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725 } satisfies Record<Activity, number>,
  goalCalories: { loss: 0.8, maintain: 1, muscle: 1.1 } satisfies Record<Goal, number>,
  minKcal: { female: 1200, male: 1500 },
  /** Grams per kg of fat-free mass. */
  proteinPerKgFfm: { loss: 2.4, maintain: 2.0, muscle: 2.2 } satisfies Record<Goal, number>,
  fatShare: 0.28,
  fatMinPerKg: 0.6,
  fatMaxShare: 0.35,
  fibrePer1000Kcal: 14,
  waterMlPerKg: 35,
  waterRangeL: [1.5, 4],
} as const

export interface Targets extends Macros {
  waterL: number
  bmr: number
  bmrFromSheet: boolean
  maintenance: number
  /** The calorie goal was lifted to the safe minimum. */
  raisedToMinimum: boolean
}

export const fatFreeMass = (scan: Pick<InBodyScan, 'weightKg' | 'bodyFatPct'>) => scan.weightKg * (1 - scan.bodyFatPct / 100)

export const bmi = (weightKg: number, heightCm: number) => weightKg / (heightCm / 100) ** 2

export const estimateBmr = (scan: Pick<InBodyScan, 'weightKg' | 'bodyFatPct'>) => RULES.bmrBase + RULES.bmrPerKgFfm * fatFreeMass(scan)

export function computeTargets(profile: Pick<Profile, 'sex' | 'activity' | 'goal'>, scan: InBodyScan): Targets {
  const ffm = fatFreeMass(scan)
  const bmr = scan.bmrKcal ?? estimateBmr(scan)
  const maintenance = bmr * RULES.activity[profile.activity]
  const wanted = maintenance * RULES.goalCalories[profile.goal]
  const kcal = Math.max(wanted, RULES.minKcal[profile.sex])

  const protein = ffm * RULES.proteinPerKgFfm[profile.goal]
  const fatFloor = Math.min(scan.weightKg * RULES.fatMinPerKg, (kcal * RULES.fatMaxShare) / 9)
  const fat = Math.max((kcal * RULES.fatShare) / 9, fatFloor)
  const carbs = Math.max(0, (kcal - protein * 4 - fat * 9) / 4)
  const [minWater, maxWater] = RULES.waterRangeL

  return {
    kcal: Math.round(kcal / 10) * 10,
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
    fibre: Math.round((kcal / 1000) * RULES.fibrePer1000Kcal),
    waterL: Math.round(Math.min(maxWater, Math.max(minWater, (scan.weightKg * RULES.waterMlPerKg) / 1000)) * 10) / 10,
    bmr: Math.round(bmr),
    bmrFromSheet: scan.bmrKcal !== undefined,
    maintenance: Math.round(maintenance),
    raisedToMinimum: kcal > wanted,
  }
}
