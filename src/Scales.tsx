import type { CSSProperties } from 'react'
import type { Judged } from './gameReview'
import { t } from './i18n'
import { usePieces } from './pieces'
import { nb } from './text'

/** Кому и насколько лучше, словами. */
export function verdictOf(white: number, score = 0): string {
  if (Math.abs(score) >= 100_000) return score > 0 ? t('Белые ставят мат') : t('Чёрные ставят мат')
  const edge = Math.abs(white - 50)
  const w = white > 50
  if (edge < 6) return t('Игра равна')
  if (edge < 20) return w ? t('Белым немного лучше') : t('Чёрным немного лучше')
  if (edge < 38) return w ? t('У белых перевес') : t('У чёрных перевес')
  return w ? t('Белые близки к победе') : t('Чёрные близки к победе')
}

/** Весы: на чашах два короля, перевешивает тот, у кого больше шансов. */
export default function Scales({ info, before, over }: { info?: Judged; before: number; over: boolean }) {
  const pieces = usePieces()
  const white = info?.white ?? 50
  const shift = Math.round(white - before)
  const pan = (x: number, king: string) => (
    <g className="scales-pan" style={{ transformOrigin: `${x}px 18px` }}>
      <path d={`M${x} 18L${x - 15} 50M${x} 18L${x + 15} 50`} />
      <circle className="scales-light" cx={x} cy="37" r="13" />
      <svg x={x - 13} y="24" width="26" height="26">{pieces[king]()}</svg>
      <path className="scales-dish" d={`M${x - 19} 50h38c-2 7-8 10-19 10s-17-3-19-10z`} />
    </g>
  )
  return (
    <div className="scales">
      <svg viewBox="0 0 160 84" aria-hidden="true" style={{ '--tilt': `${((50 - white) / 50) * 15}deg` } as CSSProperties}>
        <path className="scales-post" d="M80 10v66M58 79h44M68 76h24" />
        <g className="scales-beam">
          <path className="scales-post" d="M30 18h100" />
          {pan(30, 'wK')}
          {pan(130, 'bK')}
        </g>
        <circle cx="80" cy="18" r="4.500" />
      </svg>
      <p>
        <b>{nb(over ? t('Мат на доске.') : verdictOf(white, info?.score))}</b>
        {info && !over && <span>{Math.abs(shift) < 4 ? nb(t('Чаши почти не сдвинулись.')) : nb(shift > 0 ? t('Ход добавил белым {n}% шансов.', { n: shift }) : t('Ход добавил чёрным {n}% шансов.', { n: -shift }))}</span>}
      </p>
    </div>
  )
}
