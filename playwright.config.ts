import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  // Served from a subfolder, as on GitHub Pages.
  use: { baseURL: 'http://localhost:4173/tabaqi/' },
  // Always a fresh build: a leftover server would quietly test old code.
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173/tabaqi/', reuseExistingServer: false },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, grepInvert: /@phone/ },
  ],
})
