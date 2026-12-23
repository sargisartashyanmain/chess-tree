import { CHARACTERS } from './characters'
import { CLASSICS } from './classics'
import { ENDGAMES } from './data/endgames'
import { STAGES } from './data/roadmap'
import { ENDGAME, MIDDLEGAME } from './data/themes'
import { t } from './i18n'
import { LESSONS, studied } from './lessons'
import { passed } from './path'
import { addDays } from './schedule'
import type { Day, Progress } from './state'
import { TEMPERS } from './temper'

/** 0 — семечко, 1 — росток, 2 — растение, 3 — цветёт. */
export type Ripe = 0 | 1 | 2 | 3
export interface Plant { id: string; name: string; href: string; done: number; total: number; ripe: Ripe }
export const ripeOf = (done: number, total: number): Ripe => (done <= 0 ? 0 : done >= total ? 3 : done / total < 0.34 ? 1 : 2)

/** Сад растёт из уроков: дебюты — деревья, приёмы — цветы, окончания — кусты. */
export function garden(p: Progress) {
  const bed = (ids: string[]): Plant[] => ids.map((id) => {
    const l = LESSONS[id]
    const [done, total] = [studied(p, id), l.keys.length]
    return { id, name: l.name, href: `#/${l.section}/${id}`, done, total, ripe: ripeOf(done, total) }
  })
  return { trees: bed(Object.keys(TEMPERS)), flowers: bed(MIDDLEGAME.map((x) => x.id)), bushes: bed([...ENDGAMES.map((x) => x.id), ...ENDGAME.map((x) => x.id)]) }
}

export interface Sticker { id: string; kind: 'opening' | 'rival' | 'classic' | 'stage'; name: string; how: string; href: string; got: boolean }
/** Альбом. Считаем из прогресса, поэтому наклейки переезжают вместе с ним. */
export function stickers(p: Progress): Sticker[] {
  const beaten = new Set(p.games.filter((g) => g.result === 'win').map((g) => g.level))
  return [
    ...Object.keys(TEMPERS).map((id): Sticker => {
      const need = Math.ceil(LESSONS[id].keys.length / 2)
      return { id, kind: 'opening', name: LESSONS[id].name, how: t('Изучить {n} вариантов', { n: need }), href: `#/gambits/${id}`, got: studied(p, id) >= need }
    }),
    ...CHARACTERS.map((c, i): Sticker => ({ id: `level${i + 1}`, kind: 'rival', name: c.name, how: t('Победить соперника'), href: '#/play', got: beaten.has(i + 1) })),
    ...CLASSICS.map((c): Sticker => ({ id: c.id, kind: 'classic', name: c.name, how: t('Досмотреть партию'), href: `#/classics/${c.id}`, got: Boolean(p.classics[c.id]) })),
    ...STAGES.map((s): Sticker => ({ id: s.id, kind: 'stage', name: t(s.name), how: t('Пройти этап пути'), href: '#/roadmap', got: s.steps.every((x) => passed(p, x)) })),
  ]
}

const WORK = ['puzzles', 'lessons', 'endgames', 'reviews', 'games', 'drills'] as const
/** Насколько день был насыщен, от 0 до 4. Урок, партия и окончание весят больше задачи. */
export function effort(d?: Day): 0 | 1 | 2 | 3 | 4 {
  if (!d) return 0
  const n = d.puzzles + d.reviews + d.drills * 2 + (d.lessons + d.endgames) * 3 + d.games * 5
  return n >= 30 ? 4 : n >= 15 ? 3 : n >= 6 ? 2 : 1
}

/** Месяц по неделям с понедельника. Пустые места — null. */
export function monthGrid(month: string): (string | null)[][] {
  const first = `${month}-01`
  const shift = (new Date(`${first}T12:00:00`).getDay() + 6) % 7
  const cells: (string | null)[] = Array<null>(shift).fill(null)
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) cells.push(day)
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
}
export const shiftMonth = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number)
  const at = y * 12 + m - 1 + n
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}`
}

export interface Week extends Record<(typeof WORK)[number], number> {
  days: { day: string; effort: number }[]
  active: number
  wins: number
  /** Самый сильный из побеждённых за неделю. */
  topWin: number
  /** На сколько изменился рейтинг. null — сравнить не с чем. */
  rating: number | null
}
/** Последние семь дней, считая сегодняшний. */
export function week(p: Progress, today: string): Week {
  const list = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const mine = list.flatMap((d) => (p.days[d] ? [p.days[d]] : []))
  const sums = Object.fromEntries(WORK.map((k) => [k, mine.reduce((n, d) => n + d[k], 0)])) as Record<(typeof WORK)[number], number>
  const wins = p.games.filter((g) => g.day >= list[0] && g.day <= today && g.result === 'win')
  const before = Object.keys(p.days).filter((d) => d < list[0] && p.days[d].rating > 0).sort().at(-1)
  const rated = mine.filter((d) => d.rating > 0)
  const start = before ? p.days[before].rating : rated.length > 1 ? rated[0].rating : null
  return { ...sums, days: list.map((day) => ({ day, effort: effort(p.days[day]) })), active: mine.length, wins: wins.length, topWin: Math.max(0, ...wins.map((g) => g.level)), rating: start === null || !rated.length ? null : rated.at(-1)!.rating - start }
}
