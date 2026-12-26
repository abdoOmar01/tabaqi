import { food, recipe, recipes } from '../data/index.ts'
import { foodMacros, MACRO_KEYS, TOLERANCE, zero } from './nutrition.ts'
import type { Day, Dish, DishKind, Food, Ingredient, InBodyScan, Macros, MealSlot, Plan, Profile, Recipe, Role } from './schemas.ts'

/* ---------- What this person can eat ---------- */

type Diet = Pick<Profile, 'vegetarian' | 'allergies' | 'dislikes'>

export const isBlocked = (f: Food, diet: Diet) =>
  (diet.vegetarian && f.animal === true) || f.allergens.some((a) => diet.allergies.includes(a)) || diet.dislikes.includes(f.id)

/** The recipe's ingredients for this person, or null when an essential one is off the table. */
export function allowedIngredients(r: Recipe, diet: Diet): Ingredient[] | null {
  const kept: Ingredient[] = []
  for (const i of r.ingredients) {
    if (!isBlocked(food(i.food), diet)) kept.push(i)
    else if (!i.optional) return null
  }
  return kept
}

/* ---------- Shape of a day ---------- */

interface DishSlot {
  kind: DishKind
  share: number
}
interface MealShape {
  slot: MealSlot
  dishes: DishSlot[]
}

const one = (slot: MealSlot, kind: DishKind, share: number): MealShape => ({ slot, dishes: [{ kind, share }] })

export function dayShape(profile: Pick<Profile, 'ramadan' | 'mealsPerDay'>): MealShape[] {
  if (profile.ramadan)
    return [
      { slot: 'iftar', dishes: [{ kind: 'starter', share: 0.12 }, { kind: 'main', share: 0.33 }] },
      { slot: 'eveningSnack', dishes: [{ kind: 'snack', share: 0.13 }, { kind: 'snack', share: 0.12 }] },
      one('suhoor', 'breakfast', 0.3),
    ]
  const breakfast = (share: number) => one('breakfast', 'breakfast', share)
  const lunch = (share: number) => one('lunch', 'main', share)
  const dinner = (share: number) => one('dinner', 'main', share)
  if (profile.mealsPerDay === 3) return [breakfast(0.3), lunch(0.38), dinner(0.32)]
  if (profile.mealsPerDay === 4) return [breakfast(0.26), lunch(0.34), one('afternoonSnack', 'snack', 0.12), dinner(0.28)]
  return [breakfast(0.24), one('morningSnack', 'snack', 0.1), lunch(0.3), one('afternoonSnack', 'snack', 0.1), dinner(0.26)]
}

/* ---------- Portion solver ---------- */

const STRETCH: Record<Role, [number, number]> = {
  protein: [0.4, 2.3],
  carb: [0.4, 2.5],
  fat: [0.3, 2.2],
  veg: [0.7, 1.6],
  flavour: [1, 1],
}
/** Largest amount of one food in one dish, whatever the target. */
const MAX_G: Record<string, number> = { egg: 150, 'egg-white': 198, 'olive-oil': 18, dates: 72 }

interface Part {
  food: string
  start: number
  g: number
  min: number
  max: number
  step: number
  /** Macros of one step. */
  delta: Macros
}
interface Draft {
  recipe: string
  share: number
  scale: number
  kcal: number
  parts: Part[]
}

function draftDish(r: Recipe, ingredients: Ingredient[], share: number, target: Macros): Draft {
  const baseKcal = ingredients.reduce((s, i) => s + foodMacros(i.food, i.g).kcal, 0)
  const scale = (share * target.kcal) / baseKcal
  // Big eaters need bigger plates, so the limits grow once a dish is well past one portion.
  const roomy = Math.max(1, scale / 1.4)
  const parts = ingredients.map((i): Part => {
    const f = food(i.food)
    const low = STRETCH[f.role][0]
    const high = STRETCH[f.role][1] * roomy
    if (f.role === 'flavour') return { food: f.id, start: i.g, g: i.g, min: i.g, max: i.g, step: f.step, delta: zero() }
    const snap = (g: number) => Math.max(1, Math.round(g / f.step)) * f.step
    const max = Math.max(f.step, Math.floor(Math.min(i.g * high, (MAX_G[f.id] ?? Infinity) * roomy) / f.step + 1e-6) * f.step)
    const min = Math.min(max, Math.max(f.step, Math.ceil((i.g * low) / f.step - 1e-6) * f.step))
    const g = Math.min(max, Math.max(min, snap(i.g * scale)))
    return { food: f.id, start: i.g, g, min, max, step: f.step, delta: foodMacros(f.id, f.step) }
  })
  return { recipe: r.id, share, scale, kcal: 0, parts }
}

const NOTHING = zero()

/** 1 when a macro sits right at its tolerance. Outside it costs extra, so one bad miss never hides behind good hits. */
function miss(actual: number, target: number, tolerance: number) {
  const error = (actual - target) / (target * tolerance + 0.01)
  return error * error * (error > 1 || error < -1 ? 3 : 1)
}

/** Day-level distance from target. */
function dayCost(total: Macros, target: Macros) {
  const fibreGap = Math.max(0, 1 - total.fibre / target.fibre)
  return (
    miss(total.kcal, target.kcal, TOLERANCE.kcal) +
    miss(total.protein, target.protein, TOLERANCE.protein) +
    miss(total.carbs, target.carbs, TOLERANCE.carbs) +
    miss(total.fat, target.fat, TOLERANCE.fat) +
    fibreGap * fibreGap
  )
}

/** Keeps meals near their share of the day, and portions near the recipe's proportions. */
const mealCost = (d: Draft, kcal: number, target: Macros) => 0.3 * ((kcal / (d.share * target.kcal) - 1) / 0.25) ** 2
const partCost = (d: Draft, p: Part, g: number) => 0.03 * (g / (p.start * d.scale) - 1) ** 2

interface Move {
  d: Draft
  p: Part
  sign: 1 | -1
}

/** Hill-climbs portions one step (or, when `thorough`, one trade between two foods) at a time. */
function solve(drafts: Draft[], fixed: Macros, target: Macros, thorough: boolean): number {
  const total = { ...fixed }
  const moves: Move[] = []
  let local = 0
  for (const d of drafts) {
    d.kcal = 0
    for (const p of d.parts) {
      const m = foodMacros(p.food, p.g)
      for (const k of MACRO_KEYS) total[k] += m[k]
      d.kcal += m.kcal
      if (p.max > p.min) {
        moves.push({ d, p, sign: 1 }, { d, p, sign: -1 })
        local += partCost(d, p, p.g)
      }
    }
    local += mealCost(d, d.kcal, target)
  }

  // Meal and portion costs only change for the food that moves, so each trial is cheap.
  const next = ({ p, sign }: Move) => p.g + sign * p.step
  const legal = (m: Move) => next(m) <= m.p.max + 1e-6 && next(m) >= m.p.min - 1e-6
  const portionChange = (m: Move) => partCost(m.d, m.p, next(m)) - partCost(m.d, m.p, m.p.g)
  const mealChange = (d: Draft, kcal: number) => mealCost(d, d.kcal + kcal, target) - mealCost(d, d.kcal, target)
  const trial = zero()
  const tryMoves = (a: Move, b?: Move) => {
    const da = a.p.delta
    const db = b ? b.p.delta : NOTHING
    const sb = b ? b.sign : 1
    trial.kcal = total.kcal + a.sign * da.kcal + sb * db.kcal
    trial.protein = total.protein + a.sign * da.protein + sb * db.protein
    trial.carbs = total.carbs + a.sign * da.carbs + sb * db.carbs
    trial.fat = total.fat + a.sign * da.fat + sb * db.fat
    trial.fibre = total.fibre + a.sign * da.fibre + sb * db.fibre
    const day = dayCost(trial, target) + local
    if (!b) return day + portionChange(a) + mealChange(a.d, a.sign * da.kcal)
    const meals =
      a.d === b.d
        ? mealChange(a.d, a.sign * da.kcal + sb * db.kcal)
        : mealChange(a.d, a.sign * da.kcal) + mealChange(b.d, sb * db.kcal)
    return day + portionChange(a) + portionChange(b) + meals
  }

  let current = dayCost(total, target) + local
  for (let round = 0; round < 300; round++) {
    let best = current - 1e-6
    let pick: Move[] = []
    const open = moves.filter(legal)
    for (const m of open) {
      const c = tryMoves(m)
      if (c < best) [best, pick] = [c, [m]]
    }
    if (!pick.length && thorough)
      for (const a of open)
        if (a.sign === 1)
          for (const b of open)
            if (b.sign === -1 && b.p !== a.p) {
              const c = tryMoves(a, b)
              if (c < best) [best, pick] = [c, [a, b]]
            }
    if (!pick.length) break
    for (const m of pick) {
      m.p.g = next(m)
      m.d.kcal += m.sign * m.p.delta.kcal
      for (const k of MACRO_KEYS) total[k] += m.sign * m.p.delta[k]
    }
    current = best
    local = best - dayCost(total, target)
  }
  return current
}

const toDish = (d: Draft, skipped: string[] = []): Dish => ({
  recipe: d.recipe,
  share: d.share,
  portions: d.parts.map((p) => ({ food: p.food, g: Math.round(p.g * 100) / 100 })),
  skipped,
})

/* ---------- Building the week ---------- */

/** Small seeded generator, so the same seed always gives the same plan. */
function random(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Option = { recipe: Recipe; ingredients: Ingredient[] }

function optionsFor(diet: Diet): Record<DishKind, Option[]> {
  const pools: Record<DishKind, Option[]> = { breakfast: [], main: [], snack: [], starter: [] }
  for (const r of recipes) {
    const ingredients = allowedIngredients(r, diet)
    if (ingredients) pools[r.kind].push({ recipe: r, ingredients })
  }
  return pools
}

const DAYS = 7
const TRIES_PER_DAY = 60
/** The most promising tries get the slower, more exact solve. */
const FINALISTS = 4

export type PlanResult = { ok: true; plan: Plan } | { ok: false; reason: 'noDishes' }

export function buildPlan(profile: Profile, scan: InBodyScan, target: Macros, seed: number, createdAt = new Date().toISOString()): PlanResult {
  const pools = optionsFor(profile)
  if (!pools.breakfast.length || !pools.main.length) return { ok: false, reason: 'noDishes' }

  const rand = random(seed)
  const used = new Map<string, number>()
  let yesterday = new Set<string>()

  // A dish type with nothing left hands its calories to the rest of the day.
  const shape = dayShape(profile).map((m) => ({ ...m, dishes: m.dishes.filter((d) => pools[d.kind].length) })).filter((m) => m.dishes.length)
  const slots = shape.flatMap((m) => m.dishes)
  const kept = slots.reduce((s, d) => s + d.share, 0)

  const days: Day[] = []
  for (let day = 0; day < DAYS; day++) {
    const attempts: { cost: number; penalty: number; drafts: Draft[] }[] = []
    for (let attempt = 0; attempt < TRIES_PER_DAY; attempt++) {
      const today = new Set<string>()
      let penalty = 0
      let lastProtein = ''
      const drafts = slots.map((slot) => {
        const pool = pools[slot.kind]
        const fresh = pool.filter((o) => !today.has(o.recipe.id))
        const from = fresh.length ? fresh : pool
        // Best of two random picks by past use: varied, without being rigid.
        const pick = () => from[Math.floor(rand() * from.length)]!
        const [a, b] = [pick(), pick()]
        const times = (o: Option) => used.get(o.recipe.id) ?? 0
        const chosen = times(a) <= times(b) ? a : b
        const lead = chosen.ingredients[0]!.food
        penalty += times(chosen) * 1.2 + (yesterday.has(chosen.recipe.id) ? 1 : 0) + (today.has(chosen.recipe.id) ? 3 : 0)
        if (slot.kind === 'main') {
          if (lead === lastProtein) penalty += 0.5
          lastProtein = lead
        }
        today.add(chosen.recipe.id)
        return draftDish(chosen.recipe, chosen.ingredients, slot.share / kept, target)
      })
      attempts.push({ drafts, penalty, cost: solve(drafts, zero(), target, false) + penalty })
    }
    const finalists = attempts.sort((a, b) => a.cost - b.cost).slice(0, FINALISTS)
    for (const f of finalists) f.cost = solve(f.drafts, zero(), target, true) + f.penalty
    const { drafts } = finalists.reduce((a, b) => (b.cost < a.cost ? b : a))
    yesterday = new Set(drafts.map((d) => d.recipe))
    for (const id of yesterday) used.set(id, (used.get(id) ?? 0) + 1)
    let i = 0
    days.push({ meals: shape.map((m) => ({ slot: m.slot, dishes: m.dishes.map(() => toDish(drafts[i++]!)) })) })
  }
  const { kcal, protein, carbs, fat, fibre } = target
  return { ok: true, plan: { createdAt, scanId: scan.id, seed, target: { kcal, protein, carbs, fat, fibre }, days } }
}

/** Replaces one dish, leaving the rest of the day as it is. Null when there is no alternative. */
export function swapDish(plan: Plan, profile: Diet, at: { day: number; meal: number; dish: number }): Plan | null {
  const day = plan.days[at.day]
  const old = day?.meals[at.meal]?.dishes[at.dish]
  if (!day || !old) return null
  const others = day.meals.flatMap((m, mi) => m.dishes.filter((_, di) => mi !== at.meal || di !== at.dish))
  const pool = optionsFor(profile)[recipe(old.recipe).kind].filter(
    (o) => o.recipe.id !== old.recipe && !others.some((d) => d.recipe === o.recipe.id),
  )
  if (!pool.length) return null
  const unseen = pool.filter((o) => !old.skipped.includes(o.recipe.id))
  const candidates = unseen.length ? unseen : pool
  const skipped = unseen.length ? [...old.skipped, old.recipe] : [old.recipe]

  const fixed = zero()
  for (const d of others) for (const p of d.portions) for (const k of MACRO_KEYS) fixed[k] += foodMacros(p.food, p.g)[k]
  const week = plan.days.flatMap((d) => d.meals.flatMap((m) => m.dishes.map((x) => x.recipe)))

  let best: { cost: number; draft: Draft } | null = null
  for (const o of candidates) {
    const draft = draftDish(o.recipe, o.ingredients, old.share, plan.target)
    const cost = solve([draft], fixed, plan.target, true) + week.filter((id) => id === o.recipe.id).length * 1.2
    if (!best || cost < best.cost) best = { cost, draft }
  }
  const next = structuredClone(plan)
  next.days[at.day]!.meals[at.meal]!.dishes[at.dish] = toDish(best!.draft, skipped)
  return next
}
