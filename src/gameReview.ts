import type { Move } from 'chess.js'
import { Chess } from 'chess.js'
import { topMoves } from './engine'
import { LESSONS, fork, openingMoves, type Chapter, type Lesson } from './lessons'
import { classify, dropOf } from './classify'
import { isWeak, winning, type Quality } from './quality'
import { pathOf } from './repertoire'
import type { Repertoire, Side } from './state'

export interface Judged {
  /** Шансы белых после хода, в процентах. */
  white: number
  /** Сколько процентов шансов потерял тот, кто ходил. */
  drop: number
  quality: Quality
  /** Лучший ход, если сыгран слабый. */
  better: Move | null
  /** Самый сильный ответ на слабый ход. */
  reply: Move | null
  /** После хода движок видит мат тому, кто его сделал. */
  lost: boolean
}

function overScore(fen: string): number | null {
  const chess = new Chess(fen)
  return chess.isCheckmate() ? -100_000 : chess.isStalemate() || chess.isInsufficientMaterial() ? 0 : null
}

/** Разбирает партию ход за ходом. onStep получает готовую часть; stop прекращает работу. */
export async function judge(moves: Move[], ms: number, onStep: (done: Judged[]) => void, stop: () => boolean) {
  const look = async (fen: string) => {
    const over = overScore(fen)
    return over === null ? topMoves(fen, 2, ms) : [{ score: over, uci: '' }]
  }
  const out: Judged[] = []
  let before = await look(moves[0].before)
  for (const [i, move] of moves.entries()) {
    if (stop()) return
    const after = await look(move.after)
    const facts = {
      move,
      previous: moves[i - 1],
      best: winning(before[0].score),
      second: before[1] ? winning(before[1].score) : null,
      mine: winning(-after[0].score),
      top: before[0].uci === move.lan,
    }
    const quality = classify(facts)
    out.push({
      white: move.color === 'w' ? facts.mine : 100 - facts.mine,
      drop: dropOf(facts),
      quality,
      lost: after[0].score >= 100_000,
      reply: isWeak(quality) && after[0].uci ? new Chess(move.after).move(after[0].uci) : null,
      better: isWeak(quality) && before[0].uci ? new Chess(move.before).move(before[0].uci) : null,
    })
    before = after
    onStep([...out])
  }
}

/** Точность стороны в процентах, та же формула, что на Lichess. */
export function accuracy(moves: Move[], judged: Judged[], side: Side): number | null {
  const own = judged.filter((_, i) => moves[i].color === side)
  if (!own.length) return null
  const each = own.map((j) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * j.drop) - 3.1669)))
  return Math.round(each.reduce((a, b) => a + b, 0) / own.length)
}

export interface Left {
  /** Сколько полуходов совпало с теорией. */
  ply: number
  lesson: Lesson
  chapter: Chapter
  /** Что играют в уроке вместо сыгранного хода. Пусто — вариант пройден до конца. */
  expected: Move[]
}

/**
 * Где партия ушла из вариантов сайта. null — такого дебюта здесь нет: пары общих первых ходов
 * мало, на доске должен появиться сам дебют или тот ответ, которому посвящён вариант.
 */
export function leaveTheory(moves: Move[], side: Side): Left | null {
  let best: Left | null = null
  for (const lesson of Object.values(LESSONS)) {
    if (lesson.section !== 'gambits') continue
    const arises = openingMoves(lesson.id).length
    for (const chapter of lesson.chapters) {
      let ply = 0
      while (ply < moves.length && chapter.moves[ply]?.lan === moves[ply].lan) ply++
      if (ply < Math.min(arises, fork(lesson, chapter) || arises)) continue
      // При равной длине берём урок за ту же сторону.
      const better = !best || ply > best.ply || (ply === best.ply && best.lesson.chapters[0].side !== side && lesson.chapters[0].side === side)
      if (better) best = { ply, lesson, chapter, expected: [] }
    }
  }
  if (best && best.ply < moves.length) {
    const { ply, lesson } = best
    const next = new Map<string, Move>()
    for (const c of lesson.chapters) if (c.moves[ply] && moves.slice(0, ply).every((m, i) => c.moves[i].lan === m.lan)) next.set(c.moves[ply].lan, c.moves[ply])
    best.expected = [...next.values()]
  }
  return best
}

/** Где партия ушла из своего репертуара: номер полухода и записанные там ходы. */
export function leaveOwn(moves: Move[], own: Repertoire): { ply: number; expected: Move[] } | null {
  let ply = 0
  while (ply < moves.length && pathOf(moves.slice(0, ply + 1)) in own) ply++
  if (!ply) return null
  const at = pathOf(moves.slice(0, ply))
  const fen = moves[ply - 1].after
  const expected = Object.keys(own)
    .filter((p) => p.startsWith(`${at}/`) && !p.includes('/', at.length + 1))
    .map((p) => new Chess(fen).move(p.slice(at.length + 1)))
  return { ply, expected }
}
