import { useSyncExternalStore } from 'react'
import { dayKey, nextReview } from './schedule'
import { EMPTY, clean, type Day, type Drill, type Mark, type Mistake, type Outcome, type Progress, type Repertoire, type Side, type TestResult } from './state'

export type { Mark, Progress, TestResult }

const KEY = 'chess-trainer'

function load(): Progress {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY) ?? '{}'))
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
/** Зовёт при каждом изменении, в том числе из другой вкладки. */
export function onProgress(l: () => void) {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useProgress = () =>
  useSyncExternalStore(onProgress, getProgress)

const IDLE: Day = { puzzles: 0, lessons: 0, endgames: 0, reviews: 0, games: 0, drills: 0, rating: 0 }
export const today = () => state.days[dayKey()] ?? IDLE

/** Прибавляет сделанное к сегодняшнему дню. */
function log(add: Partial<Day>, rating = state.rating): Progress['days'] {
  const old = today()
  const day = { ...old, rating }
  for (const k of ['puzzles', 'lessons', 'endgames', 'reviews', 'games', 'drills'] as const) day[k] += add[k] ?? 0
  return { ...state.days, [dayKey()]: day }
}

/** Новый рейтинг по формуле Эло: первые 20 задач двигают его быстрее. */
export function nextRating(rating: number, puzzle: number, solved: boolean, rated: number) {
  const expected = 1 / (1 + 10 ** ((puzzle - rating) / 400))
  return Math.max(400, Math.round(rating + (rated < 20 ? 60 : 24) * ((solved ? 1 : 0) - expected)))
}

/** Задача с ошибкой возвращается по расписанию, пока её не решат верно столько раз. */
const PUZZLE_REPEATS = 3

/** Записывает попытку. Рейтинг меняет только первая. Возвращает изменение рейтинга. */
export function recordPuzzle(id: string, puzzleRating: number, solved: boolean): number {
  const first = !(id in state.puzzles)
  const rating = first ? nextRating(state.rating, puzzleRating, solved, state.rated) : state.rating
  const delta = rating - state.rating
  const key = `p:${id}`
  const now = dayKey()
  const old = state.reviews[key] ?? (state.puzzles[id] === 'fail' ? { step: 0, due: now } : undefined)
  const reviews = { ...state.reviews }
  if (!solved || old) {
    const next = nextReview(old, solved, now)
    if (solved && next.step >= PUZZLE_REPEATS) delete reviews[key]
    else reviews[key] = next
  }
  update({
    rating,
    rated: state.rated + (first ? 1 : 0),
    puzzles: { ...state.puzzles, [id]: solved ? 'ok' : 'fail' },
    reviews,
    days: log({ puzzles: 1, reviews: old && old.due <= now ? 1 : 0 }, rating),
  })
  return delta
}

/** Записывает повторение варианта по памяти. */
export function recordReview(key: string, ok: boolean) {
  const now = dayKey()
  const old = state.reviews[key] ?? { step: 0, due: now }
  update({ reviews: { ...state.reviews, [key]: nextReview(old, ok, now) }, days: log({ reviews: 1 }) })
}

/** Одна и та же позиция из разных партий — одна задача. */
export const mistakeKey = (fen: string) => fen.split(' ').slice(0, 4).join(' ')
const MISTAKES = 300

/** Добавляет ошибки из разобранной партии в повторение. Знакомые не трогает. Возвращает, сколько новых. */
export function addMistakes(list: Omit<Mistake, 'day'>[]): number {
  const day = dayKey()
  const fresh = list.filter((m) => !state.mistakes[mistakeKey(m.fen)])
  if (!fresh.length) return 0
  const all = { ...state.mistakes, ...Object.fromEntries(fresh.map((m) => [mistakeKey(m.fen), { ...m, day }])) }
  const reviews = { ...state.reviews }
  for (const m of fresh) reviews[`m:${mistakeKey(m.fen)}`] = { step: 0, due: day }
  // Старые ошибки уходят первыми, но сначала — уже выученные.
  const extra = Object.keys(all).sort((a, b) => Number(`m:${a}` in reviews) - Number(`m:${b}` in reviews) || all[a].day.localeCompare(all[b].day)).slice(0, Math.max(0, Object.keys(all).length - MISTAKES))
  for (const key of extra) {
    delete all[key]
    delete reviews[`m:${key}`]
  }
  update({ mistakes: all, reviews })
  return fresh.length
}

/** Выученная ошибка остаётся в списке, но больше не возвращается. */
export function recordMistake(key: string, ok: boolean) {
  const now = dayKey()
  const old = state.reviews[`m:${key}`]
  const reviews = { ...state.reviews }
  const next = nextReview(old ?? { step: 0, due: now }, ok, now)
  if (ok && (!old || next.step >= PUZZLE_REPEATS)) delete reviews[`m:${key}`]
  else reviews[`m:${key}`] = next
  update({ reviews, days: log({ reviews: 1 }) })
}

/** Возвращает true, если это новый рекорд. */
export function recordDrill(drill: Drill, score: number) {
  const best = score > state.vision[drill]
  update({ vision: { ...state.vision, [drill]: Math.max(score, state.vision[drill]) }, days: log({ drills: 1 }) })
  return best
}

export function recordLesson(id: string) {
  if (state.lessons[id]) return
  update({
    lessons: { ...state.lessons, [id]: true },
    reviews: { ...state.reviews, [id]: nextReview(undefined, true, dayKey()) },
    days: log({ lessons: 1 }),
  })
}
export const recordEndgame = (id: string) => update({ endgames: { ...state.endgames, [id]: true }, days: log({ endgames: 1 }) })
export const recordGame = (level: number, result: Outcome) =>
  update({ games: [...state.games, { day: dayKey(), level, result }].slice(-200), days: log({ games: 1 }) })
/** Возвращает true, если это новый рекорд. */
export function recordBlitz(score: number) {
  const best = score > state.blitz
  update({ blitz: Math.max(score, state.blitz), days: log({ puzzles: score }) })
  return best
}
export const recordClassic = (id: string) => state.classics[id] || update({ classics: { ...state.classics, [id]: true } })
export const setName = (name: string) => update({ name: name.slice(0, 24) })
export const resetProgress = () => update(EMPTY)
export const replaceProgress = (p: Progress) => update(p)
export const setAccount = (account: Progress['account']) => update({ account })
export const setRepertoire = (side: Side, moves: Repertoire) => update({ repertoire: { ...state.repertoire, [side]: moves } })

/** Тест задаёт рейтинг заново. Задачи из теста засчитываются, но рейтинг по одной не двигают. */
export function recordTest(test: TestResult, answers: [string, boolean][]) {
  const puzzles = { ...state.puzzles }
  for (const [id, ok] of answers) puzzles[id] = ok ? 'ok' : 'fail'
  update({ test, rating: test.rating, rated: Math.max(state.rated, 12), puzzles, days: log({ puzzles: answers.length }, test.rating) })
}

export function setMark(id: string, mark: Mark | null) {
  const marks = { ...state.marks }
  if (mark) marks[id] = mark
  else delete marks[id]
  update({ marks })
}
