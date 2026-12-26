import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import type { AppData } from './appData.ts'

/** Browser: downloads a file. Android: opens the share sheet, since web downloads don't work there. */
export async function exportBackup(data: AppData, date: string) {
  const name = `body-plan-${date}.json`
  const json = JSON.stringify(data, null, 2)
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 })
    try {
      await Share.share({ title: name, files: [uri] })
    } catch (e) {
      // Closing the share sheet is reported as an error.
      if (!(e instanceof Error && /cancel/i.test(e.message))) throw e
    }
    return
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
