import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { expectNoSidewaysScroll, type Lang, onboard, text } from './helpers.ts'

for (const lang of ['en', 'ar'] as Lang[]) {
  const t = text[lang]
  test(`first run to plan, swap, shopping and reload (${lang})`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

    await onboard(page, { lang })
    await expect(page.getByRole('heading', { name: t.plan.title, exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    // 82.4 kg at 24.1% -> FFM 62.5, BMR 1721, x1.375 x0.8 = 1893 -> 1,890
    await expect(page.locator('.targets li').first()).toContainText('1,890')
    await expect(page.locator('.dish')).toHaveCount(4)
    await expectNoSidewaysScroll(page)

    const title = page.locator('.dish h3').nth(1)
    const before = await title.textContent()
    await page.locator('.swap').nth(1).click()
    await expect(title).not.toHaveText(before!)
    const after = await title.textContent()

    const nav = page.getByRole('navigation')
    await nav.getByRole('link', { name: t.nav.shopping }).click()
    const first = page.locator('.shopping input').first()
    await first.check()
    await expectNoSidewaysScroll(page)

    await page.reload()
    await expect(first).toBeChecked()
    await nav.getByRole('link', { name: t.nav.scans }).click()
    await expect(page.locator('.range')).toHaveCount(2)
    await expectNoSidewaysScroll(page)
    await nav.getByRole('link', { name: t.nav.profile }).click()
    await expect(page.getByLabel(t.profile.age, { exact: true })).toHaveValue('32')
    await expectNoSidewaysScroll(page)
    await page.goBack()
    await expect(page.getByRole('heading', { name: t.scans.title })).toBeVisible()
    await nav.getByRole('link', { name: t.nav.plan }).click()
    await expect(title).toHaveText(after!)
    expect(errors).toEqual([])
  })
}

const t = text.en

test('Arabic digits and decimal marks are accepted', async ({ page }) => {
  await onboard(page, { lang: 'ar', weight: '٨٢٫٤', fat: '24,1' })
  await expect(page.locator('.targets li').first()).toContainText('1,890')
})

test('form errors explain themselves and take focus', async ({ page }) => {
  await page.goto('./#/start')
  await page.getByLabel(t.profile.age, { exact: true }).fill('7')
  await page.getByRole('button', { name: t.common.continue }).click()
  await expect(page.getByText(t.profile.sexNeeded)).toBeVisible()
  await expect(page.getByText('Enter a number from 10 to 100')).toBeVisible()
  await expect(page.getByText(t.common.required, { exact: true })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Male', exact: true })).toBeFocused()
})

test('a mismatched BMR is questioned once, then accepted', async ({ page }) => {
  await onboard(page)
  await page.goto('./#/scans/new')
  await page.getByLabel(t.scan.weightKg).fill('80')
  await page.getByLabel(t.scan.bodyFatPct).fill('22')
  await page.getByLabel(t.scan.bmrKcal).fill('1200')
  await page.getByRole('button', { name: t.common.save }).click()
  await expect(page.getByText(t.scan.warnings.bmr)).toBeVisible()
  await page.getByRole('button', { name: t.scan.saveAnyway }).click()
  await expect(page.getByRole('heading', { name: t.plan.title, exact: true })).toBeVisible()
  await page.goto('./#/scans')
  await expect(page.locator('.history li')).toHaveCount(2)
  await expect(page.getByText('-2.4')).toBeVisible()
})

test('medical conditions and unsafe fat loss stop the plan', async ({ page }) => {
  await onboard(page, { profile: (p) => p.getByLabel(t.profile.conditionOptions.kidney).check() })
  await expect(page.getByRole('heading', { name: t.plan.stopTitle })).toBeVisible()
  await expect(page.locator('.dish')).toHaveCount(0)
  await page.getByRole('link', { name: t.nav.shopping }).click()
  await expect(page.getByRole('heading', { name: t.plan.stopTitle })).toBeVisible()
  await page.getByRole('button', { name: t.plan.editProfile }).click()
  await page.getByLabel(t.profile.conditionOptions.kidney).uncheck()
  await page.getByRole('button', { name: t.common.save, exact: true }).click()
  await expect(page.locator('.dish')).toHaveCount(4)

  await page.goto('./#/scans/new')
  await page.getByLabel(t.scan.weightKg).fill('55')
  await page.getByLabel(t.scan.bodyFatPct).fill('15')
  await page.getByRole('button', { name: t.common.save }).click()
  await expect(page.locator('.toast')).toHaveText(t.profile.savedOnly)
  await expect(page.getByText(t.plan.lossReasons.lowBmi)).toBeVisible()
  await page.getByRole('button', { name: t.profile.goalOptions.maintain.title }).click()
  await expect(page.locator('.dish')).toHaveCount(4)
})

test('a new allergy and Ramadan mode rebuild the week', async ({ page }) => {
  await onboard(page)
  await page.goto('./#/profile')
  await page.getByRole('checkbox', { name: t.profile.allergyOptions.dairy, exact: true }).check()
  await page.getByRole('switch', { name: t.profile.ramadan }).check()
  await page.getByRole('button', { name: t.common.save, exact: true }).click()
  await expect(page.locator('.meal h2')).toHaveText([t.plan.slots.iftar, t.plan.slots.eveningSnack, t.plan.slots.suhoor])
  await page.goto('./#/shopping')
  await expect(page.getByRole('heading', { name: t.shopping.groups.protein })).toBeVisible()
  await expect(page.getByRole('heading', { name: t.shopping.groups.dairy, exact: true })).toHaveCount(0)
})

test('backup survives erasing everything', async ({ page }) => {
  page.on('dialog', (d) => d.accept())
  await onboard(page)
  const dish = await page.locator('.dish h3').first().textContent()
  await page.goto('./#/profile')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: t.profile.export }).click()])
  const file = await download.path()
  expect(JSON.parse(readFileSync(file, 'utf8')).version).toBe(1)
  await page.getByRole('button', { name: t.profile.erase }).click()
  await expect(page.getByRole('button', { name: t.welcome.start })).toBeVisible()

  const input = page.locator('input[type=file]')
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"version":9}') })
  await expect(page.getByText(t.profile.importFailed)).toBeVisible()
  await input.setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: readFileSync(file) })
  await expect(page.locator('.dish h3').first()).toHaveText(dish!)
})

test('unreadable saved data is set aside, not lost', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('CapacitorStorage.body-plan', '{broken'))
  await page.goto('./')
  await expect(page.getByRole('button', { name: t.welcome.start })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('CapacitorStorage.body-plan-unreadable'))).toBe('{broken')
})

test('works offline after the first visit', async ({ page, context }) => {
  await onboard(page)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.dish')).toHaveCount(4)
  await page.locator('.swap').first().click()
  await expect(page.locator('.toast')).toContainText('Changed to')
})
