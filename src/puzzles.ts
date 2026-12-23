import { Chess, type Move } from 'chess.js'
import gambitData from './data/gambit-puzzles.json'
import data from './data/puzzles.json'
import { EXAMPLES } from './data/examples'
import type { Progress } from './progress'

export interface Puzzle {
  id: string
  theme: string
  phase: string
  rating: number
  /** Позиция перед последним ходом соперника. */
  before: string
  last: string
  moves: string
}

const ALL = [...data, ...gambitData] as Puzzle[]
const shown = new Set(Object.values(EXAMPLES).flat().map((e) => e.puzzle))
/** Задачи для решения. Примеры из уроков сюда не входят: их ответ уже показан. */
export const PUZZLES = ALL.filter((p) => !shown.has(p.id))
export const puzzleById = (id: string) => ALL.find((p) => p.id === id)!
export const byTheme = (theme: string) => PUZZLES.filter((p) => p.theme === theme)

/** Ход соперника и решение: чётные ходы его, нечётные ваши. */
export function puzzleMoves(p: Puzzle): Move[] {
  const chess = new Chess(p.before)
  for (const uci of [p.last, ...p.moves.split(' ')])
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  return chess.history({ verbose: true })
}

/** Сначала новые задачи ближе всего к рейтингу, потом решённые с ошибкой, потом все остальные. */
export function pickPuzzle(pool: Puzzle[], progress: Progress, skip?: string, random = Math.random): Puzzle | null {
  const rest = pool.length > 1 ? pool.filter((p) => p.id !== skip) : pool
  const fresh = rest.filter((p) => !progress.puzzles[p.id])
  const failed = rest.filter((p) => progress.puzzles[p.id] === 'fail')
  const from = fresh.length ? fresh : failed.length ? failed : rest
  const near = [...from]
    .sort((a, b) => Math.abs(a.rating - progress.rating) - Math.abs(b.rating - progress.rating))
    .slice(0, 5)
  return near[Math.floor(random() * near.length)] ?? null
}
