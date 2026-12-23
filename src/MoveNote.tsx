import type { ReactNode } from 'react'
import { Chess, type Move } from 'chess.js'
import Badge from './Badge'
import { San } from './San'
import { describe } from './describe'
import { t } from './i18n'
import { QUALITIES, QUALITY, isWeak } from './quality'
import { setRatingsOn, useRatingsOn, type Rated } from './ratings'
import { nb } from './text'
import { moveNumber } from './tree'

/** Проигрывает ходы движка. Обрывает вариант, если ход вдруг не подходит. */
export function playLine(fen: string, uci: string[]): Move[] {
  const chess = new Chess(fen)
  const moves: Move[] = []
  try {
    for (const m of uci) moves.push(chess.move(m))
  } catch {
    // Берём то, что успели разобрать.
  }
  return moves
}

/** Оценка словами. white — сколько сотых пешки перевес белых. */
function balance(white: number, mate: number | null) {
  if (mate !== null) return white > 0 ? t('Белые ставят мат, ходов: {n}', { n: Math.abs(mate) }) : t('Чёрные ставят мат, ходов: {n}', { n: Math.abs(mate) })
  const size = Math.abs(white)
  if (size < 50) return t('Позиция примерно равна')
  if (white > 0) return size < 130 ? t('У белых немного лучше') : size < 300 ? t('У белых заметно лучше') : t('У белых решающий перевес')
  return size < 130 ? t('У чёрных немного лучше') : size < 300 ? t('У чёрных заметно лучше') : t('У чёрных решающий перевес')
}

interface Props {
  move: Move
  rated: Rated
  /** Лучший ход позиции: показываем вместо слабого. */
  best?: string
  /** Сыграть продолжение: ходы после этого. */
  onPlay?: (next: Move[]) => void
  children?: ReactNode
}

/** Насколько хорош ход и что за ним последует. */
export default function MoveNote({ move, rated, best, onPlay, children }: Props) {
  const { name, about } = QUALITY[rated.quality]
  const [, reply, ...later] = playLine(move.before, rated.pv.slice(0, 5))
  const better = isWeak(rated.quality) && best && best !== move.lan ? playLine(move.before, [best])[0] : undefined
  const sign = move.color === 'w' ? 1 : -1
  const over = move.san.endsWith('#')
  return (
    <div className="move-note">
      <p className="move-note-head"><Badge quality={rated.quality} silent /><b>{name}</b><span><span className="num">{moveNumber(move)}</span> <San move={move} /></span></p>
      <p>{over ? t('Мат. Партия окончена.') : nb(`${about} ${balance(sign * rated.score, rated.mate)}.`)}</p>
      {better && <p>{t('Сильнее было')} <b><San move={better} /></b>. {nb(describe(better))}</p>}
      {reply && <p>{t('Лучший ответ:')} <b><San move={reply} /></b>. {nb(describe(reply))}</p>}
      {later.length > 0 && (
        <p className="move-note-line">
          {t('Дальше:')}{' '}
          {later.map((m, i) => onPlay
            ? <button key={i} className="link" onClick={() => onPlay([reply, ...later.slice(0, i + 1)])}><San move={m} /></button>
            : <b key={i}><San move={m} /></b>)}
        </p>
      )}
      {children}
    </div>
  )
}

/** Переключатель оценок: кто-то хочет сначала подумать сам. */
export function RatingsSwitch({ label }: { label: string }) {
  const on = useRatingsOn()
  return <label className="switch"><input type="checkbox" checked={on} onChange={(e) => setRatingsOn(e.target.checked)} />{label}</label>
}

export function Legend() {
  return (
    <details className="legend-marks">
      <summary>{t('Что значат значки')}</summary>
      <dl>{QUALITIES.map((q) => <div key={q}><dt><Badge quality={q} silent />{QUALITY[q].name}</dt><dd>{nb(QUALITY[q].about)}</dd></div>)}</dl>
    </details>
  )
}
