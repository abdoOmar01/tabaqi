/** Retakes the README screenshots with sample data: npm run screenshots */
import { chromium, devices, type BrowserContextOptions, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { build, preview } from 'vite'
import { type Lang, onboard, text } from '../e2e/helpers.ts'

const OUT = 'docs/screenshots'
const baseURL = 'http://localhost:4174/tabaqi/'

mkdirSync(OUT, { recursive: true })
await build({ logLevel: 'warn' })
const server = await preview({ base: '/tabaqi/', preview: { port: 4174, strictPort: true } })
const browser = await chromium.launch()

async function visit(options: BrowserContextOptions, lang: Lang, take: (page: Page, shot: (name: string) => Promise<void>) => Promise<void>) {
  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce', locale: 'en-GB', ...options })
  const page = await context.newPage()
  // The same week every time, so a retake only shows real changes.
  await page.addInitScript(() => { Math.random = () => 0.3 })
  await onboard(page, { lang })
  await page.locator('.dish').first().waitFor()
  await take(page, async (name) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${OUT}/${name}.png` })
  })
  await context.close()
}

const phone: BrowserContextOptions = { ...devices['Pixel 7'], viewport: { width: 412, height: 840 }, deviceScaleFactor: 2 }

try {
  await Promise.all([
    visit({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 }, 'en', async (_, shot) => shot('desktop')),
    visit(phone, 'en', async (page, shot) => {
      await page.goto('./#/shopping')
      await page.locator('.shopping input').first().waitFor()
      await shot('shopping')
      await page.goto('./#/scans/new')
      const { scan } = text.en
      const sheet = { weightKg: '82.4', bodyFatPct: '24.1', skeletalMuscleKg: '35.2', bmrKcal: '1720', visceralFatLevel: '9' } as const
      for (const [field, value] of Object.entries(sheet)) await page.getByLabel(scan[field as keyof typeof sheet]).fill(value)
      await page.evaluate(() => { (document.activeElement as HTMLElement).blur(); scrollTo(0, 0) })
      await shot('inbody')
    }),
    visit(phone, 'ar', async (_, shot) => shot('plan-arabic')),
    visit({ ...phone, colorScheme: 'dark' }, 'en', async (_, shot) => shot('plan-dark')),
  ])
} finally {
  await browser.close()
  await server.close()
}
