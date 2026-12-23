import type { Move } from 'chess.js'
import { Chess } from 'chess.js'
import type { Team } from './engine'
import type { Candidate } from './levels'
import { LESSONS, fork, openingMoves, type Chapter, type Lesson } from './lessons'
import { classify, dropOf } from './classify'
import { isBad, isWeak, winning, type Quality } from './quality'
import { pathOf } from './repertoire'
import type { Repertoire, Side } from './state'

export interface Judged {
  /** Шансы белых после хода, в процентах. */
  white: number
  /** Сколько процентов шансов потерял тот, кто ходил. */
  drop: number
  /** Оценка после хода в сотых пешки со стороны белых. Мат — ±100000. */
  score: number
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

/** Сколько считаем каждую позицию, а потом — спорные места. */
const MS = 700
const DEEP_MS = 2500

function judgeAt(moves: Move[], seen: Candidate[][], i: number): Judged {
  const move = moves[i]
  const [before, after] = [seen[i], seen[i + 1]]
  const mine = winning(-after[0].score)
  const facts = {
    move,
    previous: moves[i - 1],
    best: winning(before[0].score),
    second: before[1] ? winning(before[1].score) : null,
    mine,
    top: before[0].uci === move.lan,
  }
  const quality = classify(facts)
  return {
    white: move.color === 'w' ? mine : 100 - mine,
    score: move.color === 'w' ? -after[0].score : after[0].score,
    drop: dropOf(facts),
    quality,
    lost: after[0].score >= 100_000,
    reply: isWeak(quality) && after[0].uci ? new Chess(move.after).move(after[0].uci) : null,
    better: isWeak(quality) && before[0].uci ? new Chess(move.before).move(before[0].uci) : null,
  }
}

/** Ходы, о которых сайт говорит что-то важное: ошибки и находки. Их проверяем второй раз. */
const matters = ({ quality, drop }: Judged) => isWeak(quality) || quality === 'great' || quality === 'brilliant' || drop >= 4

/** Сначала считает всю партию, потом дольше думает над ошибками. onProgress получает долю готового, от 0 до 1. */
export async function judge(moves: Move[], engines: Pick<Team, 'size' | 'topMoves'>, onProgress: (part: number) => void): Promise<Judged[]> {
  const fens = [moves[0].before, ...moves.map((m) => m.after)]
  const seen: Candidate[][] = []
  // На слабом устройстве поток один: считаем быстрее, чтобы не ждать минутами.
  const pace = engines.size > 1 ? 1 : 0.5
  const look = async (which: number[], ms: number, from: number, to: number) => {
    const open = which.filter((i) => {
      const over = overScore(fens[i])
      if (over !== null) seen[i] = [{ score: over, uci: '' }]
      return over === null
    })
    let done = 0
    await engines.topMoves(open.map((i) => fens[i]), 2, ms * pace, (k, list) => {
      seen[open[k]] = list
      onProgress(from + ((to - from) * ++done) / open.length)
    })
  }
  await look(fens.map((_, i) => i), MS, 0, 0.6)
  const again = new Set(moves.flatMap((_, i) => (matters(judgeAt(moves, seen, i)) ? [i, i + 1] : [])))
  await look([...again], DEEP_MS, 0.6, 1)
  return moves.map((_, i) => judgeAt(moves, seen, i))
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

export interface Best {
  /** Номер хода в партии, с нуля. */
  index: number
  why: 'mate' | 'brilliant' | 'great' | 'punish'
}
/** Лучший момент: мат, жертва, единственный ход или точный ответ на ошибку. null — ничего такого не было. */
export function bestMoment(moves: Move[], judged: Judged[], side: Side): Best | null {
  let best: (Best & { worth: number }) | null = null
  moves.forEach((m, index) => {
    if (m.color !== side || !judged[index]) return
    const { quality } = judged[index]
    const gift = judged[index - 1]
    const why = m.san.endsWith('#') ? 'mate' : quality === 'brilliant' || quality === 'great' ? quality : quality === 'best' && gift && isBad(gift.quality) ? 'punish' : null
    if (!why) return
    // Среди одинаковых важнее тот, перед которым соперник ошибся сильнее.
    const worth = { brilliant: 400, mate: 300, great: 200, punish: 100 }[why] + (gift?.drop ?? 0)
    if (!best || worth > best.worth) best = { index, why, worth }
  })
  return best && { index: (best as Best).index, why: (best as Best).why }
}
