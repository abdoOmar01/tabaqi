import { describe, expect, it } from 'vitest'
import type { InBodyScan, Profile } from '../src/domain/schemas.ts'
import { canPlan, lossBlocks, scanWarnings, stopReasons } from '../src/domain/safety.ts'
import { computeTargets } from '../src/domain/targets.ts'

const scan = (x: Partial<InBodyScan> = {}): InBodyScan => ({ id: 's', date: '2026-01-01', weightKg: 80, bodyFatPct: 20, ...x })
const profile = (x: Partial<Profile> = {}): Profile => ({
  sex: 'male', age: 30, heightCm: 178, activity: 'moderate', goal: 'loss', vegetarian: false,
  allergies: [], dislikes: [], ramadan: false, mealsPerDay: 3, conditions: [], ...x,
})

describe('targets, worked by hand', () => {
  it('80 kg man at 20% fat, moderately active, losing fat', () => {
    // FFM 64 -> BMR 370 + 21.6*64 = 1752.4 -> x1.55 = 2716.2 -> x0.8 = 2173.0
    // protein 64*2.4 = 153.6; fat 2173*.28/9 = 67.6; carbs (2173 - 614.4 - 608.4)/4 = 237.5
    expect(computeTargets(profile(), scan())).toMatchObject({
      bmr: 1752, maintenance: 2716, kcal: 2170, protein: 154, fat: 68, carbs: 238, fibre: 30, waterL: 2.8,
      bmrFromSheet: false, raisedToMinimum: false,
    })
  })
  it('uses the BMR printed on the sheet when given', () => {
    // 1700*1.55 = 2635; muscle x1.1 = 2898.5
    expect(computeTargets(profile({ goal: 'muscle' }), scan({ bmrKcal: 1700 }))).toMatchObject({
      bmr: 1700, bmrFromSheet: true, maintenance: 2635, kcal: 2900, protein: 141,
    })
  })
  it('never goes below the safe minimum', () => {
    // FFM 33.75 -> BMR 1099 -> x1.2 = 1318.8 -> x0.8 = 1055 -> lifted to 1200
    const t = computeTargets(profile({ sex: 'female', activity: 'sedentary' }), scan({ weightKg: 50, bodyFatPct: 32.5 }))
    expect(t.kcal).toBe(1200)
    expect(t.raisedToMinimum).toBe(true)
  })
  it('macros always add up to the calories', () => {
    for (const weightKg of [45, 70, 100, 150, 220])
      for (const bodyFatPct of [8, 20, 35, 55])
        for (const goal of ['loss', 'maintain', 'muscle'] as const)
          for (const sex of ['male', 'female'] as const) {
            const t = computeTargets(profile({ goal, sex, activity: 'sedentary' }), scan({ weightKg, bodyFatPct }))
            expect(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal)).toBeLessThan(15)
          }
  })
})

describe('safety', () => {
  it('stops for under-18s and each condition', () => {
    expect(stopReasons(profile({ age: 17 }))).toEqual(['under18'])
    expect(stopReasons(profile({ age: 18 }))).toEqual([])
    for (const c of ['pregnancy', 'kidney', 'glucoseMedication', 'eatingDisorder'] as const) {
      expect(stopReasons(profile({ conditions: [c] }))).toEqual([c])
      expect(canPlan(profile({ conditions: [c], goal: 'maintain' }), scan())).toBe(false)
    }
  })
  it('blocks fat loss when underweight or very lean, but not other goals', () => {
    const light = scan({ weightKg: 55 })
    expect(lossBlocks(profile(), light)).toEqual(['lowBmi'])
    expect(canPlan(profile(), light)).toBe(false)
    expect(canPlan(profile({ goal: 'muscle' }), light)).toBe(true)
    expect(lossBlocks(profile({ sex: 'female' }), scan({ bodyFatPct: 13 }))).toEqual(['lowBodyFat'])
    expect(lossBlocks(profile(), scan({ bodyFatPct: 13 }))).toEqual([])
  })
  it('flags values that disagree with each other', () => {
    expect(scanWarnings(scan({ bmrKcal: 1752, skeletalMuscleKg: 36, bodyWaterL: 46.9 }))).toEqual([])
    expect(scanWarnings(scan({ bmrKcal: 1252, skeletalMuscleKg: 63, bodyWaterL: 64 }))).toEqual(['bmr', 'muscle', 'water'])
  })
})
