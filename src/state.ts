import type { Review } from './schedule'

export type Mark = 'done' | 'learning' | 'skip'
export type Side = 'w' | 'b'
export type Outcome = 'win' | 'draw' | 'loss'
export interface TestResult {
  rating: number
  /** Половина вероятного разброса. */
  error: number
  solved: number
  /** Стадия, где ответы слабее остальных. */
  weak: 'opening' | 'middlegame' | 'endgame' | null
}
/** Что сделано за день. */
export interface Day {
  puzzles: number
  lessons: number
  endgames: number
  reviews: number
  games: number
  /** Подходы в тренажёре зрения доски. */
  drills: number
  /** Рейтинг в конце дня. */
  rating: number
}
/** Свои ходы: путь от начала партии («/e2e4/e7e5») и заметка к последнему ходу. */
export type Repertoire = Record<string, string>

/** Ошибка из своей партии, которая стала задачей. */
export interface Mistake {
  /** Позиция перед ошибкой. */
  fen: string
  /** Ход соперника перед ней: его видно на доске. Может не быть. */
  last: string
  played: string
  best: string
  day: string
}
export const DRILLS = ['coords', 'checks', 'blind'] as const
export type Drill = (typeof DRILLS)[number]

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
  /** Когда повторять: ключ варианта, «p:» и номер задачи или «my:» и путь в своём репертуаре. */
  reviews: Record<string, Review>
  days: Record<string, Day>
  /** Рекорд в задачах на время. */
  blitz: number
  /** Ошибки из своих партий. Ключ — позиция. */
  mistakes: Record<string, Mistake>
  /** Рекорды в упражнениях на зрение доски. */
  vision: Record<Drill, number>
  /** Последние партии с компьютером. */
  games: { day: string; level: number; result: Outcome }[]
  repertoire: Record<Side, Repertoire>
  /** Великие партии, досмотренные до конца. */
  classics: Record<string, true>
  /** Как человек себя назвал. */
  name: string
  /** Ник, под которым последний раз загружали партии. */
  account: { site: 'lichess' | 'chesscom'; name: string } | null
}

export const EMPTY: Progress = {
  rating: 1200, rated: 0, puzzles: {}, lessons: {}, endgames: {}, test: null, marks: {},
  reviews: {}, days: {}, blitz: 0, mistakes: {}, vision: { coords: 0, checks: 0, blind: 0 }, games: [], repertoire: { w: {}, b: {} }, classics: {}, name: '', account: null,
}

type Raw = Record<string, unknown>
const isObject = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x)
const number = (x: unknown, or: number, min = 0, max = 1e6) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : or)
const DAY = /^\d{4}-\d\d-\d\d$/
const isDay = (x: unknown): x is string => typeof x === 'string' && DAY.test(x)

const isMove = (x: unknown): x is string => typeof x === 'string' && /^[a-h][1-8][a-h][1-8][nbrq]?$/.test(x)
const isFen = (x: unknown): x is string => typeof x === 'string' && x.length < 100 && /^([1-8pnbrqkPNBRQK]{1,8}\/){7}[1-8pnbrqkPNBRQK]{1,8} [wb] [KQkq-]{1,4} [a-h1-8-]{1,2} \d+ \d+$/.test(x)

function record<T>(x: unknown, value: (v: unknown, key: string) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {}
  if (isObject(x))
    for (const [k, v] of Object.entries(x)) {
      const ok = k === '__proto__' ? undefined : value(v, k)
      if (ok !== undefined) out[k] = ok
    }
  return out
}
const one = <T extends string>(...allowed: T[]) => (v: unknown) => (allowed.includes(v as T) ? (v as T) : undefined)
const yes = (v: unknown) => (v === true ? (true as const) : undefined)
/** Путь состоит только из ходов, а каждый промежуточный ход тоже есть в репертуаре. */
function moves(x: unknown): Repertoire {
  const all = record(x, (v, k) => (/^(\/[a-h][1-8][a-h][1-8][nbrq]?)+$/.test(k) && typeof v === 'string' ? v.slice(0, 2000) : undefined))
  for (const path of Object.keys(all))
    for (let p = path.slice(0, path.lastIndexOf('/')); p; p = p.slice(0, p.lastIndexOf('/'))) all[p] ??= ''
  return all
}

/** Собирает прогресс из сохранённых данных: незнакомое и испорченное отбрасывает. */
export function clean(raw: unknown): Progress {
  const x = isObject(raw) ? raw : {}
  const test = isObject(x.test) ? x.test : null
  const own = isObject(x.repertoire) ? x.repertoire : {}
  const account = isObject(x.account) ? x.account : null
  return {
    rating: number(x.rating, 1200, 400, 3500),
    rated: number(x.rated, 0),
    puzzles: record(x.puzzles, one('ok', 'fail')),
    lessons: record(x.lessons, yes),
    endgames: record(x.endgames, yes),
    test: test && typeof test.rating === 'number'
      ? { rating: number(test.rating, 1200, 400, 3500), error: number(test.error, 200), solved: number(test.solved, 0), weak: one('opening', 'middlegame', 'endgame')(test.weak) ?? null }
      : null,
    marks: record(x.marks, one('done', 'learning', 'skip')),
    reviews: record(x.reviews, (v) => (isObject(v) && isDay(v.due) ? { step: number(v.step, 0, 0, 5), due: v.due } : undefined)),
    days: record(x.days, (v, k) =>
      isObject(v) && isDay(k)
        ? { puzzles: number(v.puzzles, 0), lessons: number(v.lessons, 0), endgames: number(v.endgames, 0), reviews: number(v.reviews, 0), games: number(v.games, 0), drills: number(v.drills, 0), rating: number(v.rating, 1200, 400, 3500) }
        : undefined),
    blitz: number(x.blitz, 0),
    mistakes: record(x.mistakes, (v) =>
      isObject(v) && isFen(v.fen) && isMove(v.played) && isMove(v.best) && isDay(v.day)
        ? { fen: v.fen, last: isMove(v.last) ? v.last : '', played: v.played, best: v.best, day: v.day }
        : undefined),
    vision: Object.fromEntries(DRILLS.map((d) => [d, number(isObject(x.vision) ? x.vision[d] : 0, 0)])) as Progress['vision'],
    games: (Array.isArray(x.games) ? x.games : []).flatMap((g) => {
      const result = isObject(g) ? one('win', 'draw', 'loss')(g.result) : undefined
      return result && isDay(g.day) ? [{ day: g.day, level: number(g.level, 1, 1, 7), result }] : []
    }).slice(-200),
    repertoire: { w: moves(own.w), b: moves(own.b) },
    classics: record(x.classics, yes),
    name: typeof x.name === 'string' ? x.name.slice(0, 24) : '',
    account: account && typeof account.name === 'string' && one('lichess', 'chesscom')(account.site)
      ? { site: account.site as 'lichess' | 'chesscom', name: account.name.slice(0, 40) }
      : null,
  }
}

const APP = 'chess-tree'
/** Увеличить, когда в прогрессе появится новое поле: старая вкладка не должна стереть его в аккаунте. */
export const VERSION = 1
export const toFile = (p: Progress) => JSON.stringify({ app: APP, version: VERSION, progress: p })
/** Прогресс из файла или null, если файл не от этого сайта. */
export function fromFile(text: string): Progress | null {
  try {
    const x = JSON.parse(text)
    return isObject(x) && x.app === APP && isObject(x.progress) ? clean(x.progress) : null
  } catch {
    return null
  }
}
