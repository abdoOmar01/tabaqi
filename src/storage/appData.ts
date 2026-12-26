import { z } from 'zod'
import { hasFood, hasRecipe } from '../data/index.ts'
import { planSchema, profileSchema, scanSchema } from '../domain/schemas.ts'

/** Everything the app remembers. Bump `version` and add a step to `parse` when the shape changes. */
export const appDataSchema = z.object({
  version: z.literal(1),
  lang: z.enum(['en', 'ar']),
  profile: profileSchema.nullable(),
  scans: z.array(scanSchema),
  plan: planSchema.nullable(),
  /** Foods ticked off on this week's shopping list. */
  ticked: z.array(z.string()),
})
export type AppData = z.infer<typeof appDataSchema>

export const emptyData = (lang: AppData['lang']): AppData => ({ version: 1, lang, profile: null, scans: [], plan: null, ticked: [] })

/** Reads saved or imported JSON. Null when it is not usable Body Plan data. */
export function parseAppData(json: string): AppData | null {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return null
  }
  const result = appDataSchema.safeParse(raw)
  if (!result.success) return null
  const data = result.data
  // A plan can outlive a recipe or food that a later version removed.
  const intact = data.plan?.days.every((d) =>
    d.meals.every((m) => m.dishes.every((x) => hasRecipe(x.recipe) && x.portions.every((p) => hasFood(p.food)))),
  )
  return { ...data, scans: sortScans(data.scans), plan: intact ? data.plan : null }
}

export const sortScans = (scans: AppData['scans']) => [...scans].sort((a, b) => a.date.localeCompare(b.date))
