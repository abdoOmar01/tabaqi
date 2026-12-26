import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { makePlan, useApp } from '../context.ts'
import { applyLang, i18n } from '../i18n/index.ts'
import { parseAppData } from '../storage/appData.ts'
import { go } from '../ui/route.ts'

export function ImportButton({ label, confirmFirst }: { label: string; confirmFirst: boolean }) {
  const { t } = useTranslation()
  const { update, notify } = useApp()
  const input = useRef<HTMLInputElement>(null)

  async function read(file: File) {
    const data = parseAppData(await file.text())
    if (!data) return notify(t('profile.importFailed'))
    if (confirmFirst && !confirm(t('profile.importConfirm'))) return
    applyLang(data.lang)
    update({ ...data, plan: data.plan ?? makePlan(data.profile, data.scans) })
    notify(i18n.getFixedT(data.lang)('profile.imported'))
    go('plan')
  }

  return (
    <>
      <button onClick={() => input.current?.click()}>{label}</button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void read(file)
        }}
      />
    </>
  )
}
