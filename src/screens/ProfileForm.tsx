import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '../context.ts'
import { foods } from '../data/index.ts'
import { ACTIVITIES, ALLERGENS, CONDITIONS, FOOD_GROUPS, GOALS, type Profile } from '../domain/schemas.ts'
import { Chips, Choice, NumberInput, Toggle, useNumberCheck } from '../ui/fields.tsx'
import { parseNumber } from '../ui/format.ts'

interface Props {
  initial: Profile | null
  submitLabel: string
  onSave: (p: Profile) => void
}

export function ProfileForm({ initial, submitLabel, onSave }: Props) {
  const { t } = useTranslation()
  const { lang } = useApp().data
  const check = useNumberCheck()
  const [age, setAge] = useState(initial ? String(initial.age) : '')
  const [height, setHeight] = useState(initial ? String(initial.heightCm) : '')
  const [sex, setSex] = useState<Profile['sex'] | null>(initial?.sex ?? null)
  const [rest, setRest] = useState<Omit<Profile, 'age' | 'heightCm' | 'sex'>>(
    initial ?? { activity: 'light', goal: 'loss', vegetarian: false, allergies: [], dislikes: [], ramadan: false, mealsPerDay: 4, conditions: [] },
  )
  const [tried, setTried] = useState(false)
  const set = (change: Partial<typeof rest>) => setRest((r) => ({ ...r, ...change }))

  const errors = { age: check('age', age, true), height: check('heightCm', height, true) }
  const groups = useMemo(() => FOOD_GROUPS.map((g) => ({ g, options: foods.filter((f) => f.group === g).map((f) => ({ value: f.id, label: f.name[lang] })) })), [lang])

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (errors.age || errors.height || !sex) {
      setTried(true)
      const form = e.currentTarget
      requestAnimationFrame(() => form.querySelector<HTMLElement>('.has-error input')?.focus())
      return
    }
    onSave({ ...rest, sex, age: parseNumber(age)!, heightCm: parseNumber(height)! })
  }

  return (
    <form onSubmit={submit} noValidate>
      <section className="card">
        <div className={tried && !sex ? 'has-error' : ''}>
          <Choice layout="segments" legend={t('profile.sex')} value={sex} onChange={setSex}
            options={(['male', 'female'] as const).map((value) => ({ value, title: t(`profile.${value}`) }))} />
          {tried && !sex && <p className="error" role="alert">{t('profile.sexNeeded')}</p>}
        </div>
        <NumberInput label={t('profile.age')} unit={t('profile.years')} value={age} onChange={setAge} error={tried ? errors.age : null} />
        <NumberInput label={t('profile.heightCm')} unit={t('unit.cm')} value={height} onChange={setHeight} error={tried ? errors.height : null} />
      </section>
      <section className="card">
        <Choice legend={t('profile.goal')} value={rest.goal} onChange={(goal) => set({ goal })}
          options={GOALS.map((value) => ({ value, title: t(`profile.goalOptions.${value}.title`), body: t(`profile.goalOptions.${value}.body`) }))} />
        <Choice legend={t('profile.activity')} value={rest.activity} onChange={(activity) => set({ activity })}
          options={ACTIVITIES.map((value) => ({ value, title: t(`profile.activityOptions.${value}.title`), body: t(`profile.activityOptions.${value}.body`) }))} />
      </section>
      <section className="card">
        <Toggle title={t('profile.ramadan')} body={t('profile.ramadanBody')} checked={rest.ramadan} onChange={(ramadan) => set({ ramadan })} />
        {!rest.ramadan && (
          <Choice layout="segments" legend={t('profile.meals')} value={rest.mealsPerDay} onChange={(mealsPerDay) => set({ mealsPerDay })}
            options={([3, 4, 5] as const).map((value) => ({ value, title: String(value) }))} />
        )}
        <Toggle title={t('profile.vegetarian')} body={t('profile.vegetarianBody')} checked={rest.vegetarian} onChange={(vegetarian) => set({ vegetarian })} />
      </section>
      <section className="card">
        <Chips legend={t('profile.allergies')} selected={rest.allergies} onChange={(allergies) => set({ allergies })}
          options={ALLERGENS.map((value) => ({ value, label: t(`profile.allergyOptions.${value}`) }))} />
        <p className="muted">{t('profile.allergyNote')}</p>
        <details>
          <summary>
            {t('profile.dislikes')}
            <span className="muted">{rest.dislikes.length ? t('profile.dislikesCount', { n: rest.dislikes.length }) : t('profile.dislikesPick')}</span>
          </summary>
          {groups.map(({ g, options }) => (
            <Chips key={g} legend={t(`shopping.groups.${g}`)} selected={rest.dislikes} onChange={(dislikes) => set({ dislikes })} options={options} />
          ))}
        </details>
      </section>
      <section className="card">
        <Chips legend={t('profile.conditions')} selected={rest.conditions} onChange={(conditions) => set({ conditions })}
          options={CONDITIONS.map((value) => ({ value, label: t(`profile.conditionOptions.${value}`) }))} />
      </section>
      <button className="primary wide">{submitLabel}</button>
    </form>
  )
}
