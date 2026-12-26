import type { TFunction } from 'i18next'
import { food } from '../data/index.ts'
import type { Lang } from '../domain/schemas.ts'

/** Latin digits in both languages, matching the printed InBody sheet. */
const locale = (lang: Lang) => (lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB')

export const num = (n: number, digits = 0) => new Intl.NumberFormat('en', { maximumFractionDigits: digits }).format(n)

/** A signed change, kept left-to-right so the sign stays put in Arabic. */
export const signed = (n: number, digits = 1) =>
  `\u2066${new Intl.NumberFormat('en', { maximumFractionDigits: digits, signDisplay: 'exceptZero' }).format(n)}\u2069`

export const date = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${iso}T12:00:00`))

export function today() {
  const d = new Date()
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}

/** Reads what people type, including Arabic digits and decimal commas. Undefined when blank, NaN when not a number. */
export function parseNumber(text: string): number | undefined {
  const plain = text
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٫,،]/g, '.')
  if (plain === '') return undefined
  return /^\d+(\.\d+)?$|^\.\d+$/.test(plain) ? Number(plain) : NaN
}

const FRACTIONS: Record<number, string> = { 0: '', 25: '¼', 50: '½', 75: '¾' }

/** 1.25 -> "1¼", to the nearest quarter. */
export function quarters(n: number) {
  const q = Math.max(1, Math.round(n * 4)) / 4
  const whole = Math.floor(q)
  return { text: `${whole || ''}${FRACTIONS[Math.round((q - whole) * 100)]}`, value: q }
}

function inUnits(t: TFunction, id: string, g: number) {
  const unit = food(id).unit
  if (!unit) return null
  const { text, value } = quarters(g / unit.g)
  // "¾ cup", "2½ cups", "3 cups": below one is singular, and only whole amounts take the special plural forms.
  if (value < 1) return t(`unit.${unit.name}Part`, { n: text })
  return Number.isInteger(value) ? t(`unit.${unit.name}`, { count: value, n: text }) : t(`unit.${unit.name}_other`, { n: text })
}

export const grams = (t: TFunction, g: number) => (g >= 1000 ? t('unit.kg', { n: num(g / 1000, 1) }) : t('unit.g', { n: num(g) }))

/** Countable foods lead with the count, everything else with the weight. */
export function portion(t: TFunction, id: string, g: number): { main: string; detail: string | null } {
  const units = inUnits(t, id, g)
  const weight = grams(t, g)
  if (!units) return { main: weight, detail: null }
  const counted = ['piece', 'slice', 'loaf'].includes(food(id).unit!.name)
  return counted ? { main: units, detail: weight } : { main: weight, detail: t('unit.about', { x: units }) }
}

/** What to put in the trolley: rounded up, whole pieces for countable foods. */
export function toBuy(t: TFunction, id: string, g: number) {
  const f = food(id)
  if (f.unit && ['piece', 'slice', 'loaf'].includes(f.unit.name)) {
    const count = Math.ceil(g / f.unit.g - 0.01)
    return t(`unit.${f.unit.name}`, { count, n: count })
  }
  const step = g >= 1000 ? 100 : g >= 100 ? 10 : 5
  const label = !f.buyFactor ? '' : f.animal || f.group === 'vegetables' ? t('shopping.raw') : t('shopping.dry')
  return `${grams(t, Math.ceil(g / step - 0.01) * step)}${label && ` ${label}`}`
}
