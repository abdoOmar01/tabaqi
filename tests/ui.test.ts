import i18next from 'i18next'
import { describe, expect, it } from 'vitest'
import { recipes } from '../src/data/index.ts'
import { shoppingList } from '../src/domain/shopping.ts'
import ar from '../src/i18n/ar.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { emptyData, parseAppData } from '../src/storage/appData.ts'
import { parseNumber, portion, quarters, toBuy } from '../src/ui/format.ts'
import { base, bodies, make } from './helpers.ts'

type Tree = { [k: string]: string | Tree }
const flat = (o: Tree, path = ''): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[path + k, v] as [string, string]] : flat(v, `${path}${k}.`)))
const baseKey = (k: string) => k.replace(/_(zero|one|two|few|many|other)$/, '')

describe('translations', () => {
  it('cover the same keys with the same placeholders', () => {
    const [e, a] = [flat(en), flat(ar)]
    expect(new Set(a.map(([k]) => baseKey(k)))).toEqual(new Set(e.map(([k]) => baseKey(k))))
    const arabic = new Map(a)
    const holes = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort()
    for (const [k, v] of e) if (baseKey(k) === k) expect(holes(arabic.get(k)!), k).toEqual(holes(v))
  })
})

describe('numbers and amounts', () => {
  it('reads what people type', () => {
    expect([' 82.4 ', '82,4', '٨٢٫٤', '۸۲', ''].map(parseNumber)).toEqual([82.4, 82.4, 82.4, 82, undefined])
    for (const bad of ['82kg', '1.2.3', '-5', '1e3', '.']) expect(parseNumber(bad), bad).toBeNaN()
  })
  it('rounds to quarters', () => {
    expect([0.05, 0.5, 1, 1.26, 2.74].map((n) => quarters(n).text)).toEqual(['¼', '½', '1', '1¼', '2¾'])
  })
  it('writes portions in both languages', async () => {
    const i18n = i18next.createInstance()
    await i18n.init({ lng: 'en', resources: { en: { translation: en }, ar: { translation: ar } } })
    const [e, a] = [i18n.getFixedT('en'), i18n.getFixedT('ar')]
    expect(portion(e, 'egg', 100)).toEqual({ main: '2 pieces', detail: '100 g' })
    expect(portion(a, 'egg', 100)).toEqual({ main: 'حبتان', detail: '100 غ' })
    expect(portion(a, 'egg', 150).main).toBe('3 حبات')
    expect(portion(e, 'pita', 96)).toEqual({ main: '1½ loaves', detail: '96 g' })
    expect(portion(e, 'rice', 160)).toEqual({ main: '160 g', detail: 'about 1 cup' })
    expect(portion(e, 'rice', 120).detail).toBe('about ¾ cup')
    expect(portion(a, 'rice', 120).detail).toBe('نحو ¾ كوب')
    expect(portion(e, 'tomato', 80)).toEqual({ main: '80 g', detail: null })
    expect(toBuy(e, 'chicken-breast', 1204)).toBe('1.3 kg raw')
    expect(toBuy(e, 'rice', 243)).toBe('250 g dry')
    expect(toBuy(e, 'egg', 260)).toBe('6 pieces')
  })
})

describe('shopping list', () => {
  it('converts cooked weights to raw and leaves nothing out', () => {
    const plan = make({})
    const items = shoppingList(plan).flatMap((s) => s.items)
    const foods = new Set(plan.days.flatMap((d) => d.meals.flatMap((m) => m.dishes.flatMap((x) => x.portions.map((p) => p.food)))))
    expect(new Set(items.map((i) => i.food))).toEqual(foods)
    const single = { ...plan, days: [{ meals: [{ slot: 'lunch' as const, dishes: [{ recipe: recipes[0]!.id, share: 1, skipped: [], portions: [{ food: 'rice', g: 200 }, { food: 'chicken-breast', g: 100 }] }] }] }] }
    expect(shoppingList(single)).toEqual([
      { group: 'protein', items: [{ food: 'chicken-breast', g: 135 }] },
      { group: 'grains', items: [{ food: 'rice', g: 70 }] },
    ])
  })
})

describe('saved data', () => {
  const data = { ...emptyData('ar'), profile: base, scans: [bodies[0]!.scan], plan: make({}) }
  it('round-trips', () => expect(parseAppData(JSON.stringify(data))).toEqual(data))
  it('rejects anything else', () => {
    for (const bad of ['', '[]', '{"version":2}', JSON.stringify({ ...data, profile: { ...base, age: 400 } })]) expect(parseAppData(bad)).toBeNull()
  })
  it('drops a plan whose recipes no longer exist, keeping the rest', () => {
    const old = structuredClone(data)
    old.plan.days[0]!.meals[0]!.dishes[0]!.recipe = 'gone'
    expect(parseAppData(JSON.stringify(old))).toEqual({ ...data, plan: null })
  })
})
