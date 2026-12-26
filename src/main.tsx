import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/600.css'
import '@fontsource/ibm-plex-sans-arabic/700.css'
import './styles.css'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App.tsx'
import { deviceLang, setupI18n } from './i18n/index.ts'
import { emptyData } from './storage/appData.ts'
import { loadData } from './storage/store.ts'

if (Capacitor.isNativePlatform())
  void NativeApp.addListener('backButton', ({ canGoBack }) => (canGoBack ? history.back() : void NativeApp.exitApp()))
else registerSW({ immediate: true })

const data = (await loadData()) ?? emptyData(deviceLang())
await setupI18n(data.lang)
createRoot(document.getElementById('root')!).render(<App initial={data} />)
