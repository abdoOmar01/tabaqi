import { expect, type Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import ar from '../src/i18n/ar.json' with { type: 'json' }

export const text = { en, ar }
export type Lang = keyof typeof text

interface Setup {
  lang?: Lang
  weight?: string
  fat?: string
  /** Extra clicks on the profile form. */
  profile?: (page: Page) => Promise<void>
}

/** Welcome -> profile -> InBody result -> plan. */
export async function onboard(page: Page, { lang = 'en', weight = '82.4', fat = '24.1', profile }: Setup = {}) {
  const t = text[lang]
  await page.goto('./')
  await page.getByRole('button', { name: lang === 'ar' ? 'العربية' : 'English' }).click()
  await page.getByRole('button', { name: t.welcome.start }).click()
  await page.getByRole('radio', { name: t.profile.male, exact: true }).check()
  await page.getByLabel(t.profile.age, { exact: true }).fill('32')
  await page.getByLabel(t.profile.heightCm).fill('178')
  await profile?.(page)
  await page.getByRole('button', { name: t.common.continue }).click()
  await page.getByLabel(t.scan.weightKg).fill(weight)
  await page.getByLabel(t.scan.bodyFatPct).fill(fat)
  await page.getByRole('button', { name: t.common.continue }).click()
}

export const expectNoSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
