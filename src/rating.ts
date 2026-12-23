import { type Puzzle } from './puzzles'

/** Оценка силы по ответам: распределение вероятностей по сетке рейтингов. */
const GRID = Array.from({ length: 65 }, (_, i) => i * 50)
const PRIOR_MEAN = 1300
const PRIOR_SD = 450
export const TEST_LENGTH = 14

export interface Answer { puzzle: Puzzle; ok: boolean }
export interface Estimate { rating: number; error: number }

const chance = (rating: number, puzzle: number) => 1 / (1 + 10 ** ((puzzle - rating) / 400))

export function estimate(answers: Answer[]): Estimate {
  const weights = GRID.map((r) =>
    answers.reduce((w, a) => w * (a.ok ? chance(r, a.puzzle.rating) : 1 - chance(r, a.puzzle.rating)), Math.exp(-(((r - PRIOR_MEAN) / PRIOR_SD) ** 2) / 2)),
  )
  const sum = weights.reduce((a, b) => a + b, 0)
  const mean = GRID.reduce((s, r, i) => s + r * weights[i], 0) / sum
  const variance = GRID.reduce((s, r, i) => s + (r - mean) ** 2 * weights[i], 0) / sum
  // Задач слабее 400 и сильнее 2400 в базе нет: за этими границами не судим.
  const rating = Math.min(2400, Math.max(400, Math.round(mean / 10) * 10))
  return { rating, error: Math.max(100, Math.round(Math.sqrt(variance) / 10) * 10) }
}

/** Следующая задача: близко к текущей оценке, стадии партии чередуются, темы не повторяются. */
export function nextTestPuzzle(pool: Puzzle[], answers: Answer[], random = Math.random): Puzzle {
  const { rating } = estimate(answers)
  const used = new Set(answers.map((a) => a.puzzle.id))
  const themes = new Set(answers.map((a) => a.puzzle.theme))
  const phase = PHASES[answers.length % PHASES.length]
  const fresh = pool.filter((p) => p.phase === phase && !used.has(p.id))
  const varied = fresh.filter((p) => !themes.has(p.theme) && Math.abs(p.rating - rating) < 150)
  const near = [...(varied.length >= 3 ? varied : fresh)].sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating)).slice(0, 4)
  return near[Math.floor(random() * near.length)]
}

export const PHASES = ['middlegame', 'endgame', 'opening'] as const
export type Phase = (typeof PHASES)[number]

/** Насколько стадия идёт лучше или хуже ожидаемого при общей оценке. */
export function phaseScores(answers: Answer[]): Record<Phase, number> {
  const { rating } = estimate(answers)
  return Object.fromEntries(
    PHASES.map((ph) => {
      const own = answers.filter((a) => a.puzzle.phase === ph)
      return [ph, own.length ? own.reduce((s, a) => s + (a.ok ? 1 : 0) - chance(rating, a.puzzle.rating), 0) / own.length : 0]
    }),
  ) as Record<Phase, number>
}

/** Самая слабая стадия. Если решено всё или ничего, сравнивать нечего. */
export function weakest(answers: Answer[]): Phase | null {
  const solved = answers.filter((a) => a.ok).length
  if (solved === 0 || solved === answers.length) return null
  const scores = phaseScores(answers)
  return [...PHASES].sort((a, b) => scores[a] - scores[b])[0]
}
