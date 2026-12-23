import { DRILLS, clean, type Day, type Progress } from './state'

/** Равны ли данные. Порядок ключей не важен. */
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && same((a as never)[k], (b as never)[k]))
}

/** Менял один — берём его. Меняли оба — решает правило. */
const pick = <T>(base: T, mine: T, theirs: T, both: (mine: T, theirs: T, base: T) => T): T =>
  same(mine, theirs) || same(theirs, base) ? mine : same(mine, base) ? theirs : both(mine, theirs, base)

/** То же для каждого ключа. Если один удалил, а другой изменил, запись остаётся. */
function records<T>(base: Record<string, T>, mine: Record<string, T>, theirs: Record<string, T>, both: (mine: T, theirs: T, base: T | undefined) => T) {
  const out: Record<string, T> = {}
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const v = pick<T | undefined>(base[k], mine[k], theirs[k], (m, h, b) => (m === undefined ? h : h === undefined ? m : both(m, h, b)))
    if (v !== undefined) out[k] = v
  }
  return out
}
const first = <T>(mine: T) => mine
const sum = (mine: number, theirs: number, base: number) => Math.max(0, mine + theirs - base)

/** Занятия за один день на двух устройствах складываются. */
function day(mine: Day, theirs: Day, base: Day | undefined): Day {
  const out = { ...mine, rating: pick(base?.rating ?? 0, mine.rating, theirs.rating, first) }
  for (const k of ['puzzles', 'lessons', 'endgames', 'reviews', 'games', 'drills'] as const) out[k] = sum(mine[k], theirs[k], base?.[k] ?? 0)
  return out
}

/** К чужому списку партий добавляет те свои, которых не было в общей версии. */
function games(mine: Progress['games'], theirs: Progress['games'], base: Progress['games']) {
  const known = new Map<string, number>()
  const key = (g: Progress['games'][number]) => `${g.day} ${g.level} ${g.result}`
  for (const g of base) known.set(key(g), (known.get(key(g)) ?? 0) + 1)
  const fresh = mine.filter((g) => {
    const n = known.get(key(g)) ?? 0
    if (n) known.set(key(g), n - 1)
    return !n
  })
  return [...theirs, ...fresh].sort((a, b) => a.day.localeCompare(b.day))
}

function rating(base: Progress, mine: Progress, theirs: Progress) {
  if (mine.rating === theirs.rating && mine.rated === theirs.rated) return mine.rating
  if (mine.rating === base.rating && mine.rated === base.rated) return theirs.rating
  if (theirs.rating === base.rating && theirs.rated === base.rated) return mine.rating
  // Тест задаёт рейтинг заново, поэтому он важнее отдельных задач.
  const tested = [!same(mine.test, base.test), !same(theirs.test, base.test)]
  if (tested[0] !== tested[1]) return tested[0] ? mine.rating : theirs.rating
  // Общей версии ещё не было: верим тому, где решено больше.
  if (!base.rated) return mine.rated >= theirs.rated ? mine.rating : theirs.rating
  return mine.rating + theirs.rating - base.rating
}

/** Сливает прогресс двух устройств. base — последняя версия, которую видели оба; для нового устройства пустая. */
export function merge(base: Progress, mine: Progress, theirs: Progress): Progress {
  return clean({
    rating: rating(base, mine, theirs),
    rated: pick(base.rated, mine.rated, theirs.rated, sum),
    puzzles: records(base.puzzles, mine.puzzles, theirs.puzzles, (m, h) => (m === 'ok' ? m : h)),
    lessons: records(base.lessons, mine.lessons, theirs.lessons, first),
    endgames: records(base.endgames, mine.endgames, theirs.endgames, first),
    classics: records(base.classics, mine.classics, theirs.classics, first),
    marks: records(base.marks, mine.marks, theirs.marks, first),
    // Лучше повторить лишний раз, чем забыть.
    reviews: records(base.reviews, mine.reviews, theirs.reviews, (m, h) => (m.due <= h.due ? m : h)),
    days: records(base.days, mine.days, theirs.days, day),
    mistakes: records(base.mistakes, mine.mistakes, theirs.mistakes, first),
    repertoire: Object.fromEntries((['w', 'b'] as const).map((s) => [s, records(base.repertoire[s], mine.repertoire[s], theirs.repertoire[s], (m, h) => m || h)])),
    blitz: pick(base.blitz, mine.blitz, theirs.blitz, Math.max),
    vision: Object.fromEntries(DRILLS.map((d) => [d, pick(base.vision[d], mine.vision[d], theirs.vision[d], Math.max)])),
    games: pick(base.games, mine.games, theirs.games, games),
    test: pick(base.test, mine.test, theirs.test, (m, h) => m ?? h),
    name: pick(base.name, mine.name, theirs.name, (m, h) => m || h),
    account: pick(base.account, mine.account, theirs.account, (m, h) => m ?? h),
  })
}
