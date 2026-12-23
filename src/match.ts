import { Chess } from 'chess.js'
import type { Side } from './state'

/** Партия двух людей. Хозяин — тот, кто прислал ссылку. */
export interface Time { base: number; inc: number }
export type Reason = 'board' | 'resign' | 'agreed' | 'time'
export interface Match {
  /** Номер партии: после реванша растёт. */
  round: number
  hostSide: Side
  time: Time | null
  /** Ходы вида e2e4. */
  moves: string[]
  /** Сколько первых ходов сделала доска: партия начинается с дебюта. */
  start: number
  /** Очки хозяина и гостя за прошлые партии. */
  score: { host: number; guest: number }
  /** Сколько миллисекунд осталось к началу текущего хода. */
  left: Record<Side, number>
  result: { winner: Side | null; reason: Reason } | null
}

export const other = (side: Side): Side => (side === 'w' ? 'b' : 'w')
export const newMatch = (hostSide: Side, time: Time | null, round = 1, opening: string[] = [], score = { host: 0, guest: 0 }): Match => ({
  round, hostSide, time, moves: opening, start: opening.length, score, left: { w: time?.base ?? 0, b: time?.base ?? 0 }, result: null,
})
/** Счёт вместе с этой партией. */
export function scoreOf(m: Match): Match['score'] {
  if (!m.result) return m.score
  const { winner } = m.result
  const host = winner === null ? 0.5 : winner === m.hostSide ? 1 : 0
  return { host: m.score.host + host, guest: m.score.guest + 1 - host }
}
/** Реванш: цвета меняются, дебют и счёт остаются. */
export const rematch = (m: Match) => newMatch(other(m.hostSide), m.time, m.round + 1, m.moves.slice(0, m.start), scoreOf(m))
export const turnOf = (m: Match): Side => (m.moves.length % 2 ? 'b' : 'w')
/** Часы идут после первого хода каждой стороны. */
export const ticking = (m: Match) => Boolean(m.time) && !m.result && m.moves.length >= m.start + 2

export function replay(moves: string[]): Chess | null {
  const chess = new Chess()
  try {
    for (const m of moves) chess.move(m)
    return chess
  } catch {
    return null
  }
}

/** Делает ход и сам замечает мат и ничью. null — ход невозможен. */
export function play(m: Match, lan: string, left?: number): Match | null {
  if (m.result) return null
  const side = turnOf(m)
  const chess = replay([...m.moves, lan])
  if (!chess) return null
  const over = chess.isGameOver()
  return {
    ...m,
    moves: [...m.moves, chess.history({ verbose: true }).at(-1)!.lan],
    left: left === undefined ? m.left : { ...m.left, [side]: left },
    result: over ? { winner: chess.isCheckmate() ? side : null, reason: 'board' } : null,
  }
}

/** Время вышло. Одним королём выиграть нельзя, тогда ничья. */
export function flag(m: Match, side: Side): Match {
  const enemy = other(side)
  const bare = replay(m.moves)!.board().flat().every((p) => !p || p.color === side || p.type === 'k')
  return { ...m, left: { ...m.left, [side]: 0 }, result: { winner: bare ? null : enemy, reason: 'time' } }
}

type Raw = Record<string, unknown>
const isObject = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x)
const isNumber = (x: unknown, max: number): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max
const DAY = 86_400_000

/** Чужие и сохранённые данные проверяем целиком: всё лишнее отбрасываем, невозможное не принимаем. */
export function cleanMatch(x: unknown): Match | null {
  if (!isObject(x) || !isNumber(x.round, 10_000) || (x.hostSide !== 'w' && x.hostSide !== 'b')) return null
  const { time, left, result, moves } = x
  if (time !== null && !(isObject(time) && isNumber(time.base, DAY) && isNumber(time.inc, DAY))) return null
  if (!isObject(left) || !isNumber(left.w, DAY) || !isNumber(left.b, DAY)) return null
  if (!Array.isArray(moves) || moves.length > 1200 || !moves.every((m) => typeof m === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m))) return null
  const start = isNumber(x.start, moves.length) && Number.isInteger(x.start) ? x.start : 0
  const score = isObject(x.score) && isNumber(x.score.host, 10_000) && isNumber(x.score.guest, 10_000) ? { host: x.score.host, guest: x.score.guest } : undefined
  let m: Match = { ...newMatch(x.hostSide, time && { base: Number((time as Raw).base), inc: Number((time as Raw).inc) }, x.round, [], score), start }
  for (const move of moves as string[]) {
    const next = m.moves.length < moves.length - 1 ? { ...m, moves: [...m.moves, move] } : play(m, move)
    if (!next) return null
    m = next
  }
  m.left = { w: left.w, b: left.b }
  if (!m.result && isObject(result) && ['resign', 'agreed', 'time'].includes(String(result.reason)) && [null, 'w', 'b'].includes(result.winner as Side | null))
    m.result = { winner: result.winner as Side | null, reason: result.reason as Reason }
  return m
}

/**
 * Что хозяин принимает от гостя после обрыва: один ход, который не успел дойти, и сдачу.
 * Остальное решает версия хозяина.
 */
export function catchUp(mine: Match, theirs: Match | null): Match {
  if (!theirs || theirs.round !== mine.round || mine.result) return mine
  const guest = other(mine.hostSide)
  const n = mine.moves.length
  let m = mine
  if (theirs.moves.length === n + 1 && turnOf(mine) === guest && mine.moves.every((x, i) => x === theirs.moves[i]))
    m = play(mine, theirs.moves[n], Math.min(theirs.left[guest], mine.left[guest] + (mine.time?.inc ?? 0))) ?? mine
  if (!m.result && theirs.result?.winner === mine.hostSide && theirs.result.reason !== 'board') m = { ...m, result: theirs.result }
  return m
}
