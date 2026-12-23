import { useState } from 'react'
import { lang, t } from './i18n'
import { fromDay } from './schedule'

const W = 640
const H = 220
const LEFT = 56
const RIGHT = 64
const TOP = 16
const BOTTOM = 28

/** Рейтинг в конце каждого дня занятий. */
export default function RatingChart({ points }: { points: { day: string; rating: number }[] }) {
  const [at, setAt] = useState<number | null>(null)
  const times = points.map((p) => fromDay(p.day).getTime())
  const values = points.map((p) => p.rating)
  // Не меньше сотни на шкале: иначе мелкие колебания выглядят обвалом.
  const low = Math.floor((Math.min(...values) - 25) / 50) * 50
  const high = Math.max(low + 100, Math.ceil((Math.max(...values) + 25) / 50) * 50)
  const span = times.at(-1)! - times[0]
  const x = (i: number) => LEFT + ((times[i] - times[0]) / span) * (W - LEFT - RIGHT)
  const y = (v: number) => TOP + ((high - v) / (high - low)) * (H - TOP - BOTTOM)
  const date = (day: string) => fromDay(day).toLocaleDateString(lang, { day: 'numeric', month: 'short' })
  const last = points.length - 1
  const shown = at ?? last

  function find(clientX: number, box: DOMRect) {
    const px = ((clientX - box.left) / box.width) * W
    setAt(points.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0))
  }

  return (
    <figure className="chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={t('Рейтинг с {from} по {to}: от {a} до {b}', { from: date(points[0].day), to: date(points[last].day), a: values[0], b: values[last] })}
        tabIndex={0}
        onPointerMove={(e) => find(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerDown={(e) => find(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerLeave={() => setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
          e.preventDefault()
          setAt(Math.min(last, Math.max(0, shown + (e.key === 'ArrowLeft' ? -1 : 1))))
        }}
      >
        {[low, (low + high) / 2, high].map((v) => (
          <g key={v}>
            <line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} />
            <text x={LEFT - 8} y={y(v) + 4} textAnchor="end">{v}</text>
          </g>
        ))}
        <text x={LEFT} y={H - 6}>{date(points[0].day)}</text>
        <text x={W - RIGHT} y={H - 6} textAnchor="end">{date(points[last].day)}</text>
        {at !== null && <line className="cross" x1={x(at)} x2={x(at)} y1={TOP} y2={H - BOTTOM} />}
        <path d={points.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(p.rating)}`).join('')} />
        <circle cx={x(shown)} cy={y(values[shown])} r={5} />
        {at === null && <text className="value" x={x(last) + 10} y={y(values[last]) + 5}>{values[last]}</text>}
      </svg>
      {at !== null && (
        <figcaption style={{ left: `${(x(at) / W) * 100}%`, top: `${(y(values[at]) / H) * 100}%` }} className={x(at) > W / 2 ? 'is-left' : undefined}>
          <b>{values[at]}</b> {date(points[at].day)}
        </figcaption>
      )}
    </figure>
  )
}
