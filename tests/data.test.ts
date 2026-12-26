import { describe, expect, it } from 'vitest'
import { food, foods, hasFood, recipes } from '../src/data/index.ts'
import { foodMacros } from '../src/domain/nutrition.ts'

describe('food and recipe data', () => {
  it('recipes only use known foods, and every food is used', () => {
    const used = new Set(recipes.flatMap((r) => r.ingredients.map((i) => i.food)))
    expect([...used].filter((id) => !hasFood(id))).toEqual([])
    expect(foods.map((f) => f.id).filter((id) => !used.has(id))).toEqual([])
  })
  it('has unique ids and real amounts', () => {
    expect(new Set(recipes.map((r) => r.id)).size).toBe(recipes.length)
    for (const r of recipes) {
      for (const i of r.ingredients) expect(i.g, `${r.id}/${i.food}`).toBeGreaterThan(0)
      expect(new Set(r.ingredients.map((i) => i.food)).size, r.id).toBe(r.ingredients.length)
      const kcal = r.ingredients.reduce((s, i) => s + foodMacros(i.food, i.g).kcal, 0)
      const [low, high] = { breakfast: [280, 620], main: [380, 760], snack: [90, 330], starter: [100, 280] }[r.kind]!
      expect(kcal, r.id).toBeGreaterThan(low!)
      expect(kcal, r.id).toBeLessThan(high!)
    }
  })
  it('has Arabic text wherever there is English', () => {
    const arabic = /[\u0600-\u06ff]/
    for (const x of [...foods.map((f) => f.name), ...recipes.flatMap((r) => [r.name, r.method])]) {
      expect(x.en).not.toMatch(arabic)
      expect(x.ar, x.en).toMatch(arabic)
    }
  })
  it('calories agree with the macros', () => {
    for (const f of foods) {
      const fromMacros = f.protein * 4 + f.carbs * 4 + f.fat * 9
      expect(Math.abs(fromMacros - f.kcal), f.id).toBeLessThan(Math.max(12, f.kcal * 0.35))
    }
  })
  it('tags the obvious allergens and animal foods', () => {
    const rules: [RegExp, string][] = [
      [/^(Nuts,)/, 'nuts'], [/^Peanut/, 'peanuts'], [/^(Milk|Cheese|Yogurt|Butter|Cream)/, 'dairy'],
      [/^(Bread|Pasta|Bulgur|Couscous|Barley|Cereals)/, 'gluten'], [/^Egg,/, 'eggs'], [/^Fish/, 'fish'],
      [/^Crustaceans/, 'shellfish'], [/^(Tofu|Edamame|Soy)/, 'soy'], [/sesame|tahini|^Hummus/, 'sesame'],
    ]
    for (const f of foods) {
      for (const [re, tag] of rules) if (re.test(f.usda)) expect(f.allergens, f.id).toContain(tag)
      expect(f.animal === true, f.id).toBe(/^(Chicken|Turkey|Beef|Lamb|Fish|Crustaceans)/.test(f.usda))
      expect(f.usda, f.id).not.toMatch(/pork|bacon|ham\b|wine|beer/i)
    }
  })
  it('methods never mention an allergen that may have been left out', () => {
    const words: Record<string, RegExp> = {
      nuts: /almond|walnut|pistachio|nuts|لوز|جوز|فستق/i, dairy: /yogurt|cheese|milk|زبادي|جبن|حليب/i, gluten: /bread|pita|خبز/i,
      eggs: /egg|بيض/i, sesame: /tahini|hummus|طحينة/i, fish: /fish|tuna|سمك|تونة/i, soy: /tofu|توفو/i, peanuts: /peanut/i, shellfish: /shrimp/i,
    }
    for (const r of recipes) {
      const tags = (optional: boolean) => new Set(r.ingredients.filter((i) => !!i.optional === optional).flatMap((i) => food(i.food).allergens))
      const required = tags(false)
      for (const a of tags(true)) if (!required.has(a)) expect(r.method.en + r.method.ar, `${r.id}/${a}`).not.toMatch(words[a]!)
    }
  })
})
