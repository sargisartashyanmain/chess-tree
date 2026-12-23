import { useSyncExternalStore } from 'react'

export interface Progress {
  rating: number
  /** Сколько задач повлияло на рейтинг. */
  rated: number
  /** ok — решена без ошибок, fail — с ошибкой или подсказкой. */
  puzzles: Record<string, 'ok' | 'fail'>
  /** Изученные части уроков. */
  lessons: Record<string, true>
  endgames: Record<string, true>
  /** Результат последнего теста рейтинга. */
  test: TestResult | null
  /** Отметки пути, поставленные вручную. */
  marks: Record<string, Mark>
}

export type Mark = 'done' | 'learning' | 'skip'
export interface TestResult {
  rating: number
  /** Половина вероятного разброса. */
  error: number
  solved: number
  /** Стадия, где ответы слабее остальных. */
  weak: 'opening' | 'middlegame' | 'endgame' | null
}

const KEY = 'chess-trainer'
const EMPTY: Progress = { rating: 1200, rated: 0, puzzles: {}, lessons: {}, endgames: {}, test: null, marks: {} }

function load(): Progress {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return EMPTY
  }
}

let state = load()
const listeners = new Set<() => void>()

function update(patch: Partial<Progress>) {
  state = { ...state, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Хранилище недоступно: прогресс живёт до закрытия вкладки.
  }
  listeners.forEach((l) => l())
}

window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  state = load()
  listeners.forEach((l) => l())
})

export const getProgress = () => state
export const useProgress = () =>
  useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, getProgress)

/** Новый рейтинг по формуле Эло: первые 20 задач двигают его быстрее. */
export function nextRating(rating: number, puzzle: number, solved: boolean, rated: number) {
  const expected = 1 / (1 + 10 ** ((puzzle - rating) / 400))
  return Math.max(400, Math.round(rating + (rated < 20 ? 60 : 24) * ((solved ? 1 : 0) - expected)))
}

/** Записывает попытку. Рейтинг меняет только первая. Возвращает изменение рейтинга. */
export function recordPuzzle(id: string, puzzleRating: number, solved: boolean): number {
  const first = !(id in state.puzzles)
  const rating = first ? nextRating(state.rating, puzzleRating, solved, state.rated) : state.rating
  const delta = rating - state.rating
  update({
    rating,
    rated: state.rated + (first ? 1 : 0),
    puzzles: { ...state.puzzles, [id]: solved ? 'ok' : 'fail' },
  })
  return delta
}

export function recordLesson(id: string) {
  if (!state.lessons[id]) update({ lessons: { ...state.lessons, [id]: true } })
}
export const recordEndgame = (id: string) => update({ endgames: { ...state.endgames, [id]: true } })
export const resetProgress = () => update(EMPTY)

/** Тест задаёт рейтинг заново. Задачи из теста засчитываются, но рейтинг по одной не двигают. */
export function recordTest(test: TestResult, answers: [string, boolean][]) {
  const puzzles = { ...state.puzzles }
  for (const [id, ok] of answers) puzzles[id] = ok ? 'ok' : 'fail'
  update({ test, rating: test.rating, rated: Math.max(state.rated, 12), puzzles })
}

export function setMark(id: string, mark: Mark | null) {
  const marks = { ...state.marks }
  if (mark) marks[id] = mark
  else delete marks[id]
  update({ marks })
}
