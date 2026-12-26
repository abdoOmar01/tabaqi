import { useCallback, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppCtx, makePlan } from './context.ts'
import { PlanScreen } from './screens/Plan.tsx'
import { ProfileForm } from './screens/ProfileForm.tsx'
import { ProfileScreen } from './screens/ProfileScreen.tsx'
import { ScanForm } from './screens/ScanForm.tsx'
import { ScanEditor, Scans } from './screens/Scans.tsx'
import { Shopping } from './screens/Shopping.tsx'
import { Welcome } from './screens/Welcome.tsx'
import type { AppData } from './storage/appData.ts'
import { saveData } from './storage/store.ts'
import { Icon } from './ui/icons.tsx'
import { go, useRoute } from './ui/route.ts'

export function App({ initial }: { initial: AppData }) {
  const { t } = useTranslation()
  const [data, setData] = useState(initial)
  const latest = useRef(initial)
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef(0)

  const notify = useCallback((text: string) => {
    clearTimeout(timer.current)
    setMessage(text)
    timer.current = window.setTimeout(() => setMessage(null), 4000)
  }, [])
  const update = useCallback(
    (change: Partial<AppData>) => {
      latest.current = { ...latest.current, ...change }
      setData(latest.current)
      saveData(latest.current).catch(() => notify(t('common.saveFailed')))
    },
    [notify, t],
  )
  const ctx = useMemo(() => ({ data, update, notify }), [data, update, notify])
  return (
    <AppCtx value={ctx}>
      <Screen data={data} update={update} />
      <div className="toast" role="status">{message && <p>{message}</p>}</div>
    </AppCtx>
  )
}

function Screen({ data, update }: { data: AppData; update: (c: Partial<AppData>) => void }) {
  const { t } = useTranslation()
  const route = useRoute()

  if (!data.profile) {
    if (route !== 'start') return <Welcome onStart={() => go('start')} />
    return (
      <main className="narrow">
        <h1>{t('profile.title')}</h1>
        <p className="muted">{t('profile.intro')}</p>
        <ProfileForm initial={null} submitLabel={t('common.continue')} onSave={(profile) => { update({ profile }); go('first-scan') }} />
      </main>
    )
  }
  if (!data.scans.length)
    return (
      <main className="narrow">
        <h1>{t('scan.newTitle')}</h1>
        <p className="muted">{t('scan.intro')}</p>
        <ScanForm submitLabel={t('common.continue')} onSave={(s) => { update({ scans: [s], plan: makePlan(data.profile, [s]), ticked: [] }); go('plan', true) }} />
      </main>
    )

  const [section, id] = route.split('/')
  const tab = section === 'shopping' || section === 'scans' || section === 'profile' ? section : 'plan'
  return (
    <div className="shell">
      <nav aria-label={t('app')}>
        {(['plan', 'shopping', 'scans', 'profile'] as const).map((name) => (
          <a key={name} href={`#/${name}`} aria-current={tab === name ? 'page' : undefined} onClick={() => scrollTo(0, 0)}>
            <Icon name={name} />
            <span>{t(`nav.${name}`)}</span>
          </a>
        ))}
      </nav>
      {tab === 'scans' ? (id ? <ScanEditor key={id} id={id} /> : <Scans />)
        : tab === 'profile' ? <ProfileScreen />
        : tab === 'shopping' && data.plan ? <Shopping />
        : <PlanScreen />}
    </div>
  )
}
