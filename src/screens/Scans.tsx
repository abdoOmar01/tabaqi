import { useTranslation } from 'react-i18next'
import { latestScan, makePlan, useApp } from '../context.ts'
import type { InBodyScan } from '../domain/schemas.ts'
import { bmi, fatFreeMass } from '../domain/targets.ts'
import { sortScans } from '../storage/appData.ts'
import { RangeBar } from '../ui/RangeBar.tsx'
import { date, num, signed } from '../ui/format.ts'
import { go } from '../ui/route.ts'
import { ScanForm } from './ScanForm.tsx'

/** Body fat ranges as printed on InBody sheets for adults. */
const BODY_FAT: Record<'male' | 'female', [number, number]> = { male: [10, 20], female: [18, 28] }

export function Scans() {
  const { t } = useTranslation()
  const { data, update, notify } = useApp()
  const profile = data.profile!
  const scan = latestScan(data.scans)!
  const previous = data.scans.at(-2)
  const fatRange = BODY_FAT[profile.sex]

  const changes: [string, number | undefined, string][] = previous
    ? [
        [t('scan.weightKg'), scan.weightKg - previous.weightKg, t('unit.kgOnly')],
        [t('scan.bodyFatPct'), scan.bodyFatPct - previous.bodyFatPct, '%'],
        [t('scan.skeletalMuscleKg'), scan.skeletalMuscleKg !== undefined && previous.skeletalMuscleKg !== undefined ? scan.skeletalMuscleKg - previous.skeletalMuscleKg : undefined, t('unit.kgOnly')],
      ]
    : []

  function remove(s: InBodyScan) {
    if (data.scans.length === 1) return notify(t('scans.last'))
    if (!confirm(t('scans.deleteConfirm', { date: date(s.date, data.lang) }))) return
    const scans = data.scans.filter((x) => x.id !== s.id)
    update(s.id === scan.id ? { scans, plan: makePlan(profile, scans), ticked: [] } : { scans })
  }

  return (
    <main>
      <header className="page-head">
        <h1>{t('scans.title')}</h1>
        <button className="primary" onClick={() => go('scans/new')}>{t('scans.add')}</button>
      </header>
      <section className="card">
        <h2>{t('scans.latest')} <small>{date(scan.date, data.lang)}</small></h2>
        <dl className="figures">
          <div><dt>{t('scan.weightKg')}</dt><dd>{t('unit.kg', { n: num(scan.weightKg, 1) })}</dd></div>
          <div><dt>{t('scans.fatFree')}</dt><dd>{t('unit.kg', { n: num(fatFreeMass(scan), 1) })}</dd></div>
          {scan.skeletalMuscleKg !== undefined && <div><dt>{t('scan.skeletalMuscleKg')}</dt><dd>{t('unit.kg', { n: num(scan.skeletalMuscleKg, 1) })}</dd></div>}
          {scan.bmrKcal !== undefined && <div><dt>{t('scan.bmrKcal')}</dt><dd>{t('unit.kcal', { n: num(scan.bmrKcal) })}</dd></div>}
          {scan.bodyWaterL !== undefined && <div><dt>{t('scan.bodyWaterL')}</dt><dd>{t('unit.l', { n: num(scan.bodyWaterL, 1) })}</dd></div>}
          {scan.inbodyScore !== undefined && <div><dt>{t('scan.inbodyScore')}</dt><dd>{num(scan.inbodyScore)}</dd></div>}
        </dl>
        <RangeBar label={t('scan.bodyFatPct')} value={scan.bodyFatPct} text={`${num(scan.bodyFatPct, 1)}%`} range={fatRange} rangeText={`\u2066${fatRange.join('–')}%\u2069`} />
        <RangeBar label={t('scans.bmi')} value={bmi(scan.weightKg, profile.heightCm)} text={num(bmi(scan.weightKg, profile.heightCm), 1)} range={[18.5, 25]} rangeText={'\u206618.5–25\u2069'} />
        {scan.visceralFatLevel !== undefined && (
          <RangeBar label={t('scan.visceralFatLevel')} value={scan.visceralFatLevel} text={num(scan.visceralFatLevel)} range={[1, 9]} rangeText={'\u20661–9\u2069'} />
        )}
      </section>
      {previous && (
        <section className="card">
          <h2>{t('scans.since', { date: date(previous.date, data.lang) })}</h2>
          <dl className="figures">
            {changes.map(([label, n, unit]) => n !== undefined && <div key={label}><dt>{label}</dt><dd>{signed(n)} {unit}</dd></div>)}
          </dl>
        </section>
      )}
      <section className="card">
        <h2>{t('scans.history')}</h2>
        <ul className="history">
          {[...data.scans].reverse().map((s) => (
            <li key={s.id}>
              <span><b>{date(s.date, data.lang)}</b><small>{t('unit.kg', { n: num(s.weightKg, 1) })}{t('common.comma')}<bdi>{num(s.bodyFatPct, 1)}%</bdi></small></span>
              <button className="quiet" onClick={() => go(`scans/${s.id}`)}>{t('common.edit')}</button>
              <button className="quiet" onClick={() => remove(s)}>{t('common.delete')}</button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

export function ScanEditor({ id }: { id: string }) {
  const { t } = useTranslation()
  const { data, update, notify } = useApp()
  const existing = data.scans.find((s) => s.id === id)
  return (
    <main className="narrow">
      <h1>{t(existing ? 'scan.editTitle' : 'scan.newTitle')}</h1>
      <p className="muted">{t('scan.intro')}</p>
      <ScanForm
        initial={existing}
        submitLabel={t('common.save')}
        onSave={(s) => {
          const scans = sortScans([...data.scans.filter((x) => x.id !== s.id), s])
          const plan = makePlan(data.profile, scans)
          update({ scans, plan, ticked: [] })
          notify(t(plan ? 'profile.saved' : 'profile.savedOnly'))
          go('plan', true)
        }}
      />
    </main>
  )
}
