import type { Condition, InBodyScan, Profile } from './schemas.ts'
import { bmi, estimateBmr, fatFreeMass } from './targets.ts'

export type StopReason = 'under18' | Condition
export type LossBlock = 'lowBmi' | 'lowBodyFat'
export type ScanWarning = 'bmr' | 'muscle' | 'water'

const MIN_BMI_FOR_LOSS = 18.5
/** Around essential body fat, losing more is not a sensible goal. */
const MIN_BODY_FAT_FOR_LOSS = { male: 6, female: 14 }

/** Situations that need a professional's plan, not a generated one. */
export function stopReasons(profile: Profile): StopReason[] {
  return [...(profile.age < 18 ? (['under18'] as const) : []), ...profile.conditions]
}

export function lossBlocks(profile: Pick<Profile, 'sex' | 'heightCm'>, scan: InBodyScan): LossBlock[] {
  const blocks: LossBlock[] = []
  if (bmi(scan.weightKg, profile.heightCm) < MIN_BMI_FOR_LOSS) blocks.push('lowBmi')
  if (scan.bodyFatPct < MIN_BODY_FAT_FOR_LOSS[profile.sex]) blocks.push('lowBodyFat')
  return blocks
}

export const canPlan = (profile: Profile, scan: InBodyScan) =>
  stopReasons(profile).length === 0 && (profile.goal !== 'loss' || lossBlocks(profile, scan).length === 0)

/** Values on one sheet should agree with each other; a mismatch usually means a typo. */
export function scanWarnings(scan: Omit<InBodyScan, 'id' | 'date'>): ScanWarning[] {
  const ffm = fatFreeMass(scan)
  const outside = (value: number | undefined, low: number, high: number) => value !== undefined && (value < low || value > high)
  const warnings: ScanWarning[] = []
  if (outside(scan.bmrKcal, estimateBmr(scan) * 0.9, estimateBmr(scan) * 1.1)) warnings.push('bmr')
  if (outside(scan.skeletalMuscleKg, ffm * 0.45, ffm * 0.65)) warnings.push('muscle')
  if (outside(scan.bodyWaterL, ffm * 0.65, ffm * 0.8)) warnings.push('water')
  return warnings
}
