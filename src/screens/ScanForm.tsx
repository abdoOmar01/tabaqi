import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { type ScanWarning, scanWarnings } from '../domain/safety.ts'
import type { InBodyScan, NumberField } from '../domain/schemas.ts'
import { NumberInput, useNumberCheck } from '../ui/fields.tsx'
import { parseNumber, today } from '../ui/format.ts'

const NEEDED = ['weightKg', 'bodyFatPct'] as const
const EXTRA = ['skeletalMuscleKg', 'bmrKcal', 'visceralFatLevel', 'bodyWaterL', 'inbodyScore'] as const
type Field = (typeof NEEDED)[number] | (typeof EXTRA)[number]
const UNITS: Partial<Record<Field, string>> = { weightKg: 'unit.kgOnly', bodyFatPct: 'unit.percent', skeletalMuscleKg: 'unit.kgOnly', bmrKcal: 'unit.kcalOnly', bodyWaterL: 'unit.lOnly' }

interface Props {
  /** May be partly filled, so a future sheet reader can hand over what it found. */
  initial?: Partial<InBodyScan>
  submitLabel: string
  onSave: (s: InBodyScan) => void
}

export function ScanForm({ initial, submitLabel, onSave }: Props) {
  const { t } = useTranslation()
  const check = useNumberCheck()
  const [date, setDate] = useState(initial?.date ?? today())
  const [text, setText] = useState<Record<Field, string>>(
    () => Object.fromEntries([...NEEDED, ...EXTRA].map((f) => [f, initial?.[f]?.toString() ?? ''])) as Record<Field, string>,
  )
  const [tried, setTried] = useState(false)
  const [warnings, setWarnings] = useState<ScanWarning[]>([])

  const needed = (f: Field) => (NEEDED as readonly NumberField[]).includes(f)
  const errors = Object.fromEntries([...NEEDED, ...EXTRA].map((f) => [f, check(f, text[f], needed(f))])) as Record<Field, string | null>
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today()

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!dateOk || Object.values(errors).some(Boolean)) {
      setTried(true)
      const form = e.currentTarget
      requestAnimationFrame(() => form.querySelector<HTMLElement>('.has-error input')?.focus())
      return
    }
    const values = Object.fromEntries([...NEEDED, ...EXTRA].flatMap((f) => (text[f].trim() ? [[f, parseNumber(text[f])!]] : [])))
    const scan = { ...values, id: initial?.id ?? Date.now().toString(36), date } as InBodyScan
    const found = scanWarnings(scan)
    // The first save shows the warning; saving again without changes accepts it.
    if (found.length && !warnings.length) return setWarnings(found)
    onSave(scan)
  }

  const field = (f: Field) => (
    <NumberInput
      key={f}
      label={t(`scan.${f}`)}
      unit={UNITS[f] && t(UNITS[f])}
      value={text[f]}
      optional={!needed(f)}
      error={tried ? errors[f] : null}
      onChange={(v) => {
        setText((x) => ({ ...x, [f]: v }))
        setWarnings([])
      }}
    />
  )

  return (
    <form onSubmit={submit} noValidate>
      <section className="card">
        <h2>{t('scan.main')}</h2>
        <div className={`row-field ${tried && !dateOk ? 'has-error' : ''}`}>
          <label htmlFor="scan-date">{t('scan.date')}</label>
          <span className="entry">
            <input id="scan-date" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
          </span>
          {tried && !dateOk && <p className="error">{t('common.dateNeeded')}</p>}
        </div>
        {NEEDED.map(field)}
      </section>
      <section className="card">
        <h2>{t('scan.more')}</h2>
        <p className="muted">{t('scan.moreBody')}</p>
        {EXTRA.map(field)}
      </section>
      {warnings.length > 0 && (
        <div className="notice" role="alert">
          <b>{t('scan.warnTitle')}</b>
          <ul>{warnings.map((w) => <li key={w}>{t(`scan.warnings.${w}`)}</li>)}</ul>
        </div>
      )}
      <button className="primary wide">{warnings.length ? t('scan.saveAnyway') : submitLabel}</button>
    </form>
  )
}
