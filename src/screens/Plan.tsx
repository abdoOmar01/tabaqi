import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { latestScan, makePlan, useApp } from '../context.ts'
import { food, recipe } from '../data/index.ts'
import { dayMacros, dishMacros, missedTargets, TOLERANCE } from '../domain/nutrition.ts'
import { isBlocked, swapDish } from '../domain/planner.ts'
import { lossBlocks, stopReasons } from '../domain/safety.ts'
import type { Dish, Macros, Profile } from '../domain/schemas.ts'
import { computeTargets, fatFreeMass, RULES } from '../domain/targets.ts'
import { num, portion } from '../ui/format.ts'
import { Icon } from '../ui/icons.tsx'
import { go } from '../ui/route.ts'

export function PlanScreen() {
  const { data } = useApp()
  const profile = data.profile!
  const scan = latestScan(data.scans)!
  if (stopReasons(profile).length || (profile.goal === 'loss' && lossBlocks(profile, scan).length) || !data.plan) return <NoPlan />
  return <Week />
}

function NoPlan() {
  const { t } = useTranslation()
  const { data, update } = useApp()
  const profile = data.profile!
  const stops = stopReasons(profile)
  const blocks = profile.goal === 'loss' ? lossBlocks(profile, latestScan(data.scans)!) : []
  const setGoal = (goal: Profile['goal']) => {
    const next = { ...profile, goal }
    update({ profile: next, plan: makePlan(next, data.scans), ticked: [] })
  }
  const edit = <button onClick={() => go('profile')}>{t('plan.editProfile')}</button>
  if (stops.length)
    return (
      <main className="narrow">
        <h1>{t('plan.stopTitle')}</h1>
        <ul>{stops.map((s) => <li key={s}>{t(`plan.stopReasons.${s}`)}</li>)}</ul>
        <p>{t('plan.stopBody')}</p>
        {edit}
      </main>
    )
  if (blocks.length)
    return (
      <main className="narrow">
        <h1>{t('plan.lossTitle')}</h1>
        <ul>{blocks.map((b) => <li key={b}>{t(`plan.lossReasons.${b}`)}</li>)}</ul>
        <p>{t('plan.lossBody')}</p>
        <div className="stack">
          <button className="primary" onClick={() => setGoal('maintain')}>{t('profile.goalOptions.maintain.title')}</button>
          <button onClick={() => setGoal('muscle')}>{t('profile.goalOptions.muscle.title')}</button>
        </div>
      </main>
    )
  return (
    <main className="narrow">
      <h1>{t('plan.emptyTitle')}</h1>
      <p>{t('plan.emptyBody')}</p>
      {edit}
    </main>
  )
}

function Week() {
  const { t } = useTranslation()
  const { data, update, notify } = useApp()
  const { lang } = data
  const profile = data.profile!
  const plan = data.plan!
  const [dayIndex, setDayIndex] = useState(0)
  const day = plan.days[dayIndex]!
  const actual = dayMacros(day)
  const missed = missedTargets(actual, plan.target)

  function swap(meal: number, dish: number) {
    const next = swapDish(plan, profile, { day: dayIndex, meal, dish })
    if (!next) return notify(t('plan.noSwap'))
    update({ plan: next })
    notify(t('plan.swapped', { dish: recipe(next.days[dayIndex]!.meals[meal]!.dishes[dish]!.recipe).name[lang] }))
  }

  return (
    <main className="week">
      <header className="page-head">
        <h1>{t('plan.title')}</h1>
        <button onClick={() => confirm(t('plan.regenerateConfirm')) && update({ plan: makePlan(profile, data.scans), ticked: [] })}>{t('plan.regenerate')}</button>
      </header>
      <div className="days" role="group" aria-label={t('plan.title')}>
        {plan.days.map((_, i) => (
          <button key={i} aria-pressed={i === dayIndex} aria-label={t('plan.day', { n: i + 1 })} onClick={() => setDayIndex(i)}>{i + 1}</button>
        ))}
      </div>
      <aside>
        <section className="card">
          <h2>{t('plan.forDay', { n: dayIndex + 1 })}</h2>
          <TargetRows actual={actual} target={plan.target} />
          <p className="muted fine">{t('plan.band')}</p>
          {missed.length > 0 && <p className="notice">{t('plan.missed', { list: missed.map((k) => t(`plan.${k}`)).join(t('common.comma')) })}</p>}
          <HowItWorks />
        </section>
      </aside>
      <div className="meals">
        {day.meals.map((m, mi) => (
          <section key={m.slot} className="meal">
            <h2>{t(`plan.slots.${m.slot}`)}</h2>
            {m.dishes.map((d, di) => <DishCard key={`${dayIndex}-${di}-${d.recipe}`} dish={d} onSwap={() => swap(mi, di)} />)}
          </section>
        ))}
        <p className="muted fine">
          {t('plan.disclaimer')} {profile.allergies.length > 0 && t('plan.allergyDisclaimer')}
        </p>
      </div>
    </main>
  )
}

/** Each bar's band is the accepted range around the target, like "normal" on the InBody sheet. */
function TargetRows({ actual, target }: { actual: Macros; target: Macros }) {
  const { t } = useTranslation()
  const rows = ['kcal', 'protein', 'carbs', 'fat', 'fibre'] as const
  return (
    <ul className="targets">
      {rows.map((k) => {
        const tolerance = k === 'fibre' ? null : TOLERANCE[k]
        const at = (x: number) => `${Math.min(100, (x / (target[k] * 1.3)) * 100)}%`
        const value = k === 'kcal' ? num(actual[k]) : t('unit.g', { n: num(actual[k]) })
        const goal = k === 'kcal' ? num(target[k]) : t('unit.g', { n: num(target[k]) })
        return (
          <li key={k} className={k}>
            <span>{t(`plan.${k}`)}</span>
            <span className="figure"><b>{value}</b> / {goal}</span>
            <span className="bar" aria-hidden="true">
              {tolerance !== null && <em style={{ insetInlineStart: at(target[k] * (1 - tolerance)), inlineSize: `${((tolerance * 2) / 1.3) * 100}%` }} />}
              <i style={{ inlineSize: at(actual[k]) }} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function HowItWorks() {
  const { t } = useTranslation()
  const { data } = useApp()
  const profile = data.profile!
  const scan = latestScan(data.scans)!
  const x = computeTargets(profile, scan)
  return (
    <>
      <p className="muted">{t(profile.ramadan ? 'plan.waterTipRamadan' : 'plan.waterTip', { l: num(x.waterL, 1) })}</p>
      <details>
        <summary>{t('plan.how')}</summary>
        <ol>
          <li>{x.bmrFromSheet ? t('plan.howBmrSheet', { bmr: num(x.bmr) }) : t('plan.howBmrFormula', { bmr: num(x.bmr), ffm: num(fatFreeMass(scan), 1) })}</li>
          <li>{t('plan.howMaintenance', { maintenance: num(x.maintenance) })}</li>
          <li>{t(`plan.howGoal.${profile.goal}`)} {x.raisedToMinimum && t('plan.howMinimum', { kcal: num(x.kcal) })}</li>
          <li>{t('plan.howProtein', { perKg: RULES.proteinPerKgFfm[profile.goal] })}</li>
        </ol>
      </details>
    </>
  )
}

function DishCard({ dish, onSwap }: { dish: Dish; onSwap: () => void }) {
  const { t } = useTranslation()
  const { data } = useApp()
  const { lang } = data
  const r = recipe(dish.recipe)
  const macros = dishMacros(dish)
  const leftOut = r.ingredients.filter((i) => isBlocked(food(i.food), data.profile!)).map((i) => food(i.food).name[lang])
  return (
    <article className="card dish">
      <header>
        <div>
          <h3>{r.name[lang]}</h3>
          <p className="muted">
            {t('unit.kcal', { n: num(macros.kcal) })} · {t('plan.protein')} {t('unit.g', { n: num(macros.protein) })}
          </p>
        </div>
        <button className="quiet swap" onClick={onSwap} aria-label={t('plan.swapLabel', { dish: r.name[lang] })}>
          <Icon name="swap" />
          <span>{t('plan.swap')}</span>
        </button>
      </header>
      <ul className="portions">
        {dish.portions.map((p) => {
          const f = food(p.food)
          const { main, detail } = portion(t, p.food, p.g)
          return (
            <li key={p.food}>
              <span>{f.name[lang]}{f.state && <small> {t(`state.${f.state}`)}</small>}</span>
              <span>{detail && <small>{detail}</small>} <b>{main}</b></span>
            </li>
          )
        })}
      </ul>
      <details>
        <summary>{t('plan.method')}</summary>
        <p>{r.method[lang]}</p>
        {leftOut.length > 0 && <p className="muted">{t('plan.leftOut', { foods: leftOut.join(t('common.comma')) })}</p>}
      </details>
    </article>
  )
}
