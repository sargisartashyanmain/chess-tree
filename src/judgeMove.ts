import { Chess, type Move } from 'chess.js'
import { playLine } from './MoveNote'
import { evaluate } from './engine'
import { classify } from './classify'
import { isWeak, winning, type Quality } from './quality'

export interface MoveVerdict {
  quality: Quality
  /** Оценка в сотых пешки со стороны того, кто ходил. */
  score: number
  /** Как соперник ответит и что будет дальше. */
  reply: Move[]
  better: Move | null
}

/** Разбирает один ход: качество и лучшее продолжение. */
export async function judgeMove(move: Move): Promise<MoveVerdict> {
  const game = new Chess(move.after)
  const before = await evaluate(move.before)
  const after = game.isGameOver() ? { score: game.isCheckmate() ? -100_000 : 0, pv: [] } : await evaluate(move.after)
  const top = before.pv[0] === move.lan
  const quality = classify({ move, best: winning(before.score), second: null, mine: winning(-after.score), top })
  return {
    quality,
    score: -after.score,
    reply: playLine(move.after, after.pv.slice(0, 3)),
    better: isWeak(quality) && !top ? playLine(move.before, before.pv.slice(0, 1))[0] ?? null : null,
  }
}
