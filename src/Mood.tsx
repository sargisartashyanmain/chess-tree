import type { Temper } from './temper'
import { t } from './i18n'
import { nb } from './text'

export const Sign = ({ temper }: { temper: Temper }) => (
  <svg className="sign" viewBox="0 0 24 24" aria-hidden="true"><path d={temper.sign} /></svg>
)

/** Нрав дебюта и его острота: сколько искр из пяти горит. */
export function Mood({ temper }: { temper: Temper }) {
  return (
    <div className="mood">
      <p>{nb(temper.mood)}</p>
      <p className="mood-heat" title={t('Острота {n} из 5', { n: temper.heat })}>
        <span aria-hidden="true">{t('Острота')}</span>
        {[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= temper.heat ? 'is-on' : undefined} aria-hidden="true" />)}
        <span className="sr-only">{t('Острота {n} из 5', { n: temper.heat })}</span>
      </p>
    </div>
  )
}
