import { LESSONS } from './lessons'
import { PUZZLES, type Puzzle } from './puzzles'
import type { Progress } from './state'

export interface ThemeStat { id: string; lesson: string; name: string; ok: number; total: number }

const byLesson = new Map(Object.values(LESSONS).flatMap((l) => (l.tasks ? [[l.tasks, l] as const] : [])))
/** Меньше задач на тему ничего не говорят о силе. */
export const ENOUGH = 3

/** Доля верных с поправкой: одна ошибка в двух задачах ещё не слабость. */
const share = (s: ThemeStat) => (s.ok + 1) / (s.total + 2)

/** Темы, по которым решали задачи, от слабых к сильным. */
export function themeStats(p: Progress): ThemeStat[] {
  const stats = new Map<string, ThemeStat>()
  for (const { id, theme } of PUZZLES) {
    const result = p.puzzles[id]
    const lesson = byLesson.get(theme)
    if (!result || !lesson) continue
    const s = stats.get(theme) ?? { id: theme, lesson: `#/${lesson.section}/${lesson.id}`, name: lesson.name, ok: 0, total: 0 }
    stats.set(theme, { ...s, ok: s.ok + (result === 'ok' ? 1 : 0), total: s.total + 1 })
  }
  return [...stats.values()].sort((a, b) => share(a) - share(b) || b.total - a.total)
}

/** До трёх самых слабых тем, где решено меньше трёх четвертей. */
export const weakThemes = (p: Progress) => themeStats(p).filter((s) => s.total >= ENOUGH && s.ok / s.total < 0.75).slice(0, 3)
export function weakPool(p: Progress): Puzzle[] {
  const weak = new Set(weakThemes(p).map((s) => s.id))
  return PUZZLES.filter((x) => weak.has(x.theme))
}
