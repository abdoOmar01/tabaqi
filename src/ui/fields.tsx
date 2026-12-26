import { type ReactNode, useId } from 'react'
import { useTranslation } from 'react-i18next'
import { type NumberField, RANGES } from '../domain/schemas.ts'
import { parseNumber } from './format.ts'

export function useNumberCheck() {
  const { t } = useTranslation()
  /** Error text, or null when the value is fine. */
  return (field: NumberField, text: string, required: boolean): string | null => {
    const n = parseNumber(text)
    if (n === undefined) return required ? t('common.required') : null
    const [min, max] = RANGES[field]
    if (Number.isNaN(n) || n < min || n > max || (field === 'age' && !Number.isInteger(n))) return t('common.range', { min, max })
    return null
  }
}

interface NumberInputProps {
  label: string
  unit?: string
  value: string
  onChange: (v: string) => void
  error?: string | null
  optional?: boolean
}

/** One row of the form, laid out like a line on the printed sheet. */
export function NumberInput({ label, unit, value, onChange, error, optional }: NumberInputProps) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <div className={`row-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>
        {label}
        {optional && <small>{t('common.optional')}</small>}
      </label>
      <span className="entry">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          dir="ltr"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-e` : undefined}
        />
        <span className="unit" aria-hidden={!unit}>{unit}</span>
      </span>
      {error && <p className="error" id={`${id}-e`}>{error}</p>}
    </div>
  )
}

interface ChoiceProps<T extends string | number> {
  legend: string
  value: T | null
  options: { value: T; title: string; body?: string }[]
  onChange: (v: T) => void
  layout?: 'segments' | 'list'
}

export function Choice<T extends string | number>({ legend, value, options, onChange, layout = 'list' }: ChoiceProps<T>) {
  const name = useId()
  return (
    <fieldset className={`choice ${layout}`}>
      <legend>{legend}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>
              <b>{o.title}</b>
              {o.body && <small>{o.body}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Toggle({ title, body, checked, onChange }: { title: string; body?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <span>
        <b>{title}</b>
        {body && <small>{body}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

interface ChipsProps<T extends string> {
  legend: ReactNode
  hideLegend?: boolean
  options: { value: T; label: string }[]
  selected: T[]
  onChange: (v: T[]) => void
}

export function Chips<T extends string>({ legend, hideLegend, options, selected, onChange }: ChipsProps<T>) {
  return (
    <fieldset className="chips">
      <legend className={hideLegend ? 'visually-hidden' : ''}>{legend}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value}>
            <input
              type="checkbox"
              checked={selected.includes(o.value)}
              onChange={(e) => onChange(e.target.checked ? [...selected, o.value] : selected.filter((v) => v !== o.value))}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
