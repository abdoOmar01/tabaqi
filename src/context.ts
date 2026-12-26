import { createContext, useContext } from 'react'
import { buildPlan } from './domain/planner.ts'
import { canPlan } from './domain/safety.ts'
import type { InBodyScan, Plan, Profile } from './domain/schemas.ts'
import { computeTargets } from './domain/targets.ts'
import type { AppData } from './storage/appData.ts'

export interface AppContext {
  data: AppData
  /** Saves and re-renders. */
  update: (change: Partial<AppData>) => void
  /** Short confirmation shown at the bottom of the screen. */
  notify: (message: string) => void
}

export const AppCtx = createContext<AppContext | null>(null)

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp needs AppCtx')
  return ctx
}

export const latestScan = (scans: InBodyScan[]) => scans.at(-1)

/** A fresh week, or null when safety rules or food choices leave no plan. */
export function makePlan(profile: Profile | null, scans: InBodyScan[], seed = Math.floor(Math.random() * 2 ** 31)): Plan | null {
  const scan = latestScan(scans)
  if (!profile || !scan || !canPlan(profile, scan)) return null
  const result = buildPlan(profile, scan, computeTargets(profile, scan), seed)
  return result.ok ? result.plan : null
}
