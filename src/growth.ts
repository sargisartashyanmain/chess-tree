import type { Growth } from './Mascot'
import { addDays, dayKey } from './schedule'
import type { Progress } from './state'

const KEY = 'chess-rostok'
/** Дней занятий, после которых грива становится густой. */
export const DAYS = 5

/** passed — доля пройденных главных тем пути, от 0 до 1. */
export function growthOf(p: Progress, passed: number): Growth {
  if (passed >= 1) return 4
  if (passed >= 0.5) return 3
  return Object.keys(p.days).length >= DAYS ? 2 : 1
}

/** Считать путь умеют страницы, где загружены уроки. Остальные берут последний ответ отсюда. */
export function saveGrowth(growth: Growth) {
  try {
    localStorage.setItem(KEY, String(growth))
  } catch {
    // Хранилище недоступно: Росток останется жеребёнком.
  }
}
export function savedGrowth(p: Progress): Growth {
  let saved = 1
  try {
    saved = Number(localStorage.getItem(KEY))
  } catch {
    // Как выше.
  }
  return Math.max(growthOf(p, 0), [1, 2, 3, 4].includes(saved) && Object.keys(p.days).length ? saved : 1) as Growth
}

/** Больше недели без занятий: листья желтеют. */
export function longAway(p: Progress, today = dayKey()) {
  const last = Object.keys(p.days).sort().at(-1)
  return last !== undefined && last < addDays(today, -7)
}
