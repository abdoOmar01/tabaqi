import { useApp } from '../context.ts'
import { applyLang } from '../i18n/index.ts'

/** Each language is written in itself, so it can be found from the other one. */
export function LanguagePicker() {
  const { data, update } = useApp()
  return (
    <div className="lang" role="group" aria-label="Language / اللغة">
      {([['en', 'English'], ['ar', 'العربية']] as const).map(([lang, name]) => (
        <button
          key={lang}
          lang={lang}
          aria-pressed={data.lang === lang}
          onClick={() => {
            applyLang(lang)
            update({ lang })
          }}
        >
          {name}
        </button>
      ))}
    </div>
  )
}
