import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { Lang } from '../domain/schemas.ts'
import ar from './ar.json' with { type: 'json' }
import en from './en.json' with { type: 'json' }

export const i18n = i18next.createInstance()

export async function setupI18n(lang: Lang) {
  await i18n.use(initReactI18next).init({
    lng: lang,
    fallbackLng: 'en',
    resources: { en: { translation: en }, ar: { translation: ar } },
    interpolation: { escapeValue: false },
  })
  applyLang(lang)
}

export function applyLang(lang: Lang) {
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  document.title = i18n.getFixedT(lang)('app')
  if (i18n.language !== lang) void i18n.changeLanguage(lang)
}

export const deviceLang = (): Lang => (navigator.language.startsWith('ar') ? 'ar' : 'en')
