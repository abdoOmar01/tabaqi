/**
 * Builds src/data/foods.json from the USDA SR Legacy rows in the `tempo-food-db`
 * package. Every food is matched by its exact USDA name; the build fails if a name
 * is missing, or is shared by rows with different values and no `kcal` picks one.
 *
 *   npm run foods
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { foodList } from './food-list.ts'

interface Row {
  name: string
  kcal_per_100g: number
  protein_g: number
  carbs_g: number
  fat_g: number
  fiber_g: number
  source: string | null
}

const root = new URL('..', import.meta.url)
const rows = (JSON.parse(readFileSync(new URL('node_modules/tempo-food-db/data/tempolife-foods.json', root), 'utf8')) as Row[]).filter(
  (r) => r.source === 'usda_sr_legacy',
)

const problems: string[] = []
const seen = new Set<string>()
const foods = foodList.map(({ pickKcal, ...food }) => {
  if (seen.has(food.id)) problems.push(`${food.id}: duplicate id`)
  seen.add(food.id)
  const matches = rows.filter((r) => r.name === food.usda && (pickKcal === undefined || r.kcal_per_100g === pickKcal))
  const distinct = new Set(matches.map((r) => [r.kcal_per_100g, r.protein_g, r.carbs_g, r.fat_g].join()))
  if (distinct.size !== 1) problems.push(`${food.id}: ${distinct.size} different USDA rows named "${food.usda}"`)
  const r = matches[0]
  return { ...food, kcal: r?.kcal_per_100g, protein: r?.protein_g, carbs: r?.carbs_g, fat: r?.fat_g, fibre: r?.fiber_g }
})

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
writeFileSync(new URL('src/data/foods.json', root), '[\n' + foods.map((f) => '  ' + JSON.stringify(f)).join(',\n') + '\n]\n')
console.log(`${foods.length} foods written`)
