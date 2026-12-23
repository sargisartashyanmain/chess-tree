import { useEffect, useSyncExternalStore } from 'react'
import type { Move } from 'chess.js'
import { explore, stopExploring, type Line } from './engine'
import { classify, dropOf } from './classify'
import { winning, type Quality } from './quality'
import { movesFor } from './tree'

export interface Rated {
  quality: Quality
  /** Сколько процентов шансов теряет ход. */
  drop: number
  /** Оценка в сотых пешки со стороны того, кто ходит. */
  score: number
  mate: number | null
  /** Ожидаемое продолжение, начиная с этого хода. */
  pv: string[]
}
export interface Ratings { done: boolean; best: string; moves: ReadonlyMap<string, Rated> }
/** Позиция и ход, который к ней привёл. */
export interface Position { fen: string; previous?: Move }

/** Раньше показывать нельзя: на глубине 6–8 лучший ход иногда оказывается грубой ошибкой, с 10 советы уже надёжны. */
const FIRST_DEPTH = 10

let store: ReadonlyMap<string, Ratings> = new Map()
const listeners = new Set<() => void>()
let wanted: Position[] = []
let running: string | null = null
let failed = false

function put(fen: string, ratings: Ratings) {
  const next = new Map(store)
  if (next.size > 400) next.delete(next.keys().next().value!)
  store = next.set(fen, ratings)
  listeners.forEach((f) => f())
}

export function rate({ fen, previous }: Position, found: Line[], done: boolean): Ratings {
  const best = winning(found[0].score)
  const second = found[1] ? winning(found[1].score) : null
  const byLan = new Map(movesFor(fen).map((m) => [m.lan, m]))
  const moves = new Map<string, Rated>()
  found.forEach(({ uci, score, mate, pv }, i) => {
    const move = byLan.get(uci)
    if (!move) return
    const facts = { move, previous, best, second, mine: winning(score), top: i === 0 }
    moves.set(uci, { quality: classify(facts), drop: dropOf(facts), score, mate, pv })
  })
  return { done, best: found[0].uci, moves }
}

async function work() {
  if (running) return
  for (;;) {
    const next = wanted.find((p) => !store.get(p.fen)?.done)
    if (!next || failed) return
    const count = movesFor(next.fen).length
    if (!count) {
      put(next.fen, { done: true, best: '', moves: new Map() })
      continue
    }
    running = next.fen
    let last: Line[] = []
    try {
      const finished = await explore(next.fen, count, () => wanted.some((p) => p.fen === next.fen), (found, depth) => {
        last = found
        if (depth >= FIRST_DEPTH) put(next.fen, rate(next, found, false))
      })
      if (finished) put(next.fen, last.length ? rate(next, last, true) : { done: true, best: '', moves: new Map() })
    } catch {
      failed = true
      listeners.forEach((f) => f())
    } finally {
      running = null
    }
  }
}

function want(positions: Position[]) {
  wanted = positions
  failed = false
  if (running && !positions.some((p) => p.fen === running)) stopExploring()
  void work()
}

const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => listeners.delete(f)
}

/** Оценки всех ходов в этих позициях, по порядку важности. Уже посчитанное берётся из памяти. */
export function useRatings(positions: Position[]) {
  const all = useSyncExternalStore(subscribe, () => store)
  const broken = useSyncExternalStore(subscribe, () => failed)
  useEffect(() => want(positions), [positions.map((p) => p.fen).join()])
  useEffect(() => () => want([]), [])
  return { of: (move: Move): Rated | undefined => all.get(move.before)?.moves.get(move.lan), at: (fen: string) => all.get(fen), broken }
}

const KEY = 'chess-ratings'
let on = true
try {
  on = localStorage.getItem(KEY) !== 'off'
} catch {
  // Хранилище недоступно: оценки просто включены.
}
/** Показывать ли качество ходов. Общая настройка для доски, партий и окончаний. */
export const useRatingsOn = () => useSyncExternalStore(subscribe, () => on)
export function setRatingsOn(next: boolean) {
  on = next
  try {
    localStorage.setItem(KEY, next ? 'on' : 'off')
  } catch {
    // Выбор забудется после закрытия страницы.
  }
  listeners.forEach((f) => f())
}
