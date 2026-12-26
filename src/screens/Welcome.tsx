import { useTranslation } from 'react-i18next'
import { ImportButton } from './ImportButton.tsx'
import { LanguagePicker } from './LanguagePicker.tsx'

export function Welcome({ onStart }: { onStart: () => void }) {
  const { t } = useTranslation()
  return (
    <main className="welcome">
      <p className="wordmark">{t('app')}</p>
      <LanguagePicker />
      <div className="sheet-art" aria-hidden="true">
        {[62, 38, 81, 50].map((w, i) => (
          <span key={i}><i style={{ inlineSize: `${w}%` }} /></span>
        ))}
      </div>
      <h1>{t('welcome.title')}</h1>
      <p>{t('welcome.body')}</p>
      <p className="muted">{t('welcome.privacy')}</p>
      <div className="stack">
        <button className="primary" onClick={onStart}>{t('welcome.start')}</button>
        <ImportButton label={t('welcome.import')} confirmFirst={false} />
      </div>
    </main>
  )
}
