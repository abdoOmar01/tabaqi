import { Preferences } from '@capacitor/preferences'
import { type AppData, parseAppData } from './appData.ts'

// The app's first name. Changing it would orphan everyone's saved data.
const KEY = 'body-plan'
const UNREADABLE_KEY = 'body-plan-unreadable'

/** Device storage: Android preferences in the app, localStorage in the browser. */
export async function loadData(): Promise<AppData | null> {
  const { value } = await Preferences.get({ key: KEY })
  if (value === null) return null
  const data = parseAppData(value)
  // Never let a fresh start overwrite data we merely failed to read.
  if (!data) await Preferences.set({ key: UNREADABLE_KEY, value })
  return data
}

let queue: Promise<unknown> = Promise.resolve()

/** Saves in order, so a slow write can't land after a newer one. */
export function saveData(data: AppData): Promise<void> {
  const write = queue.then(() => Preferences.set({ key: KEY, value: JSON.stringify(data) }))
  queue = write.catch(() => {})
  return write
}
