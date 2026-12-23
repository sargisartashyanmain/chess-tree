import type { Move } from 'chess.js'
import MoveNote from './MoveNote'
import { RatingsToggle } from './RatingsToggle'
import { t } from './i18n'
import { useRatings, useRatingsOn, type Position } from './ratings'
import type { Side } from './state'

/**
 * Оценка своих ходов в партии с компьютером. Возможные ходы не оцениваем вслух:
 * это была бы подсказка. Пока человек думает, движок готовит оценку его ответа.
 */
export function useOwnMove(trail: Move[], side: Side, fen: string, thinking: boolean, from = 0) {
  const on = useRatingsOn()
  const i = trail.findLastIndex((m, i) => m.color === side && i >= from)
  const own = trail[i] as Move | undefined
  const positions: Position[] = []
  if (on && own) positions.push({ fen: own.before, previous: trail[i - 1] })
  if (on && thinking) positions.push({ fen, previous: trail.at(-1) })
  const ratings = useRatings(positions)
  const rated = on && own ? ratings.of(own) : undefined
  const taken = own && trail.slice(i + 1).some((m) => m.to === own.to)
  return {
    mark: own && rated && !taken ? { square: own.to, quality: rated.quality } : undefined,
    qualityOf: (m: Move) => (on && m.color === side && trail.indexOf(m) >= from ? ratings.of(m)?.quality : undefined),
    note: (
      <>
        {own && rated && <MoveNote move={own} rated={rated} best={ratings.at(own.before)?.best} />}
        <RatingsToggle label={t('Оценивать мои ходы')} />
      </>
    ),
  }
}
