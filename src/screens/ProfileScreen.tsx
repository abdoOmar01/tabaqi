import { useTranslation } from 'react-i18next'
import { makePlan, useApp } from '../context.ts'
import { emptyData } from '../storage/appData.ts'
import { exportBackup } from '../storage/backup.ts'
import { today } from '../ui/format.ts'
import { go } from '../ui/route.ts'
import { ImportButton } from './ImportButton.tsx'
import { LanguagePicker } from './LanguagePicker.tsx'
import { ProfileForm } from './ProfileForm.tsx'

export function ProfileScreen() {
  const { t } = useTranslation()
  const { data, update, notify } = useApp()
  return (
    <main className="narrow">
      <header className="page-head">
        <h1>{t('profile.title')}</h1>
        <LanguagePicker />
      </header>
      <ProfileForm
        initial={data.profile}
        submitLabel={t('common.save')}
        onSave={(profile) => {
          // Always rebuild: a new allergy must never leave an old meal behind.
          const plan = makePlan(profile, data.scans)
          update({ profile, plan, ticked: [] })
          notify(t(plan ? 'profile.saved' : 'profile.savedOnly'))
          go('plan')
        }}
      />
      <section className="card">
        <h2>{t('profile.backup')}</h2>
        <p className="muted">{t('profile.backupBody')}</p>
        <div className="stack">
          <button onClick={() => exportBackup(data, today()).catch(() => notify(t('profile.exportFailed')))}>{t('profile.export')}</button>
          <ImportButton label={t('profile.import')} confirmFirst />
          <button
            className="danger"
            onClick={() => {
              if (!confirm(t('profile.eraseConfirm'))) return
              update(emptyData(data.lang))
              go('', true)
            }}
          >
            {t('profile.erase')}
          </button>
        </div>
      </section>
      <p className="muted fine">{t('profile.sources')}</p>
    </main>
  )
}
