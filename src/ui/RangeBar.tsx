import { useTranslation } from 'react-i18next'

interface Props {
  label: string
  value: number
  text: string
  /** Typical range; the bar gives it the middle third, as on the printed sheet. */
  range: [number, number]
  rangeText: string
}

/** Under / typical / over, the way an InBody sheet shows it. */
export function RangeBar({ label, value, text, range: [low, high], rangeText }: Props) {
  const { t } = useTranslation()
  const zone = value < low ? 'under' : value > high ? 'over' : 'normal'
  const position =
    value < low ? (Math.max(0, value) / low) * 33.3 : value <= high ? 33.3 + ((value - low) / (high - low)) * 33.4 : 66.7 + Math.min(1, (value - high) / high) * 33.3
  return (
    <div className="range">
      <div className="range-head">
        <b>{label}</b>
        <span className="figure">{text}</span>
      </div>
      <div className="range-track" aria-hidden="true">
        <i className={zone === 'under' ? 'on' : ''} />
        <i className={zone === 'normal' ? 'on normal' : 'normal'} />
        <i className={zone === 'over' ? 'on' : ''} />
        <span style={{ insetInlineStart: `${Math.min(99, Math.max(1, position))}%` }} />
      </div>
      <small>
        {t(`scans.${zone}`)}{t('common.comma')}{t('scans.typical', { range: rangeText })}
      </small>
    </div>
  )
}
