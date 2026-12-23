import { Chess } from 'chess.js'
import { expect, test } from 'vitest'
import { CLASSICS } from './classics'
import { effort, garden, monthGrid, ripeOf, shiftMonth, stickers, week } from './collection'
import { LESSONS } from './lessons'
import { film } from './opera'
import { holidayOf, phaseOf, seasonOf } from './seasons'
import { EMPTY, clean, type Day } from './state'

test('великие партии: ходы по правилам, все кончаются матом, фигуры на своих местах', () => {
  for (const c of CLASSICS) {
    const { moves, frames } = film(c.moves)
    expect(moves.at(-1)!.san, c.id).toMatch(/#$/)
    moves.forEach((m, i) => {
      expect(m.san, c.id).toBe(c.moves[i])
      const real = new Chess(m.after).board().flat().flatMap((p) => (p ? [p.square + p.color + p.type.toUpperCase()] : [])).sort()
      expect(frames[i + 1].filter((a) => !a.gone).map((a) => a.at + a.code).sort(), `${c.id} ${i}`).toEqual(real)
    })
    for (const n of Object.keys(c.notes)) expect(moves[Number(n)], `${c.id} ${n}`).toBeDefined()
  }
})

test('сад и альбом растут из прогресса', () => {
  expect([ripeOf(0, 9), ripeOf(1, 9), ripeOf(4, 9), ripeOf(9, 9)]).toEqual([0, 1, 2, 3])
  const all = garden(EMPTY)
  expect(all.trees.length + all.flowers.length + all.bushes.length).toBe(Object.keys(LESSONS).length)
  expect(stickers(EMPTY).filter((s) => s.got)).toEqual([])
  const p = { ...EMPTY, lessons: Object.fromEntries(LESSONS.evans.keys.map((k) => [k, true as const])), classics: { opera: true as const }, games: [{ day: '2026-12-20', level: 3, result: 'win' as const }] }
  expect(garden(p).trees.find((x) => x.id === 'evans')!.ripe).toBe(3)
  expect(stickers(p).filter((s) => s.got).map((s) => s.id)).toEqual(expect.arrayContaining(['evans', 'opera', 'level3']))
  expect(new Set(stickers(p).map((s) => s.id)).size).toBe(stickers(p).length)
})

const day = (patch: Partial<Day>): Day => ({ puzzles: 0, lessons: 0, endgames: 0, reviews: 0, games: 0, drills: 0, rating: 1200, ...patch })
test('календарь: недели с понедельника, месяцы листаются через год', () => {
  const dec = monthGrid('2026-12')
  expect(dec[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
  expect(dec.flat().filter(Boolean)).toHaveLength(31)
  expect([shiftMonth('2026-12', 1), shiftMonth('2026-01', -1)]).toEqual(['2027-01', '2025-12'])
  expect([effort(), effort(day({ puzzles: 1 })), effort(day({ games: 1, puzzles: 3 })), effort(day({ puzzles: 40 }))]).toEqual([0, 1, 2, 4])
})

test('неделя: суммы, победы и рейтинг только за семь дней', () => {
  const p = {
    ...EMPTY,
    days: { '2026-12-10': day({ puzzles: 9, rating: 1180 }), '2026-12-17': day({ puzzles: 5, rating: 1210 }), '2026-12-23': day({ puzzles: 7, games: 2, rating: 1260 }) },
    games: [{ day: '2026-12-10', level: 6, result: 'win' as const }, { day: '2026-12-23', level: 2, result: 'win' as const }, { day: '2026-12-23', level: 3, result: 'loss' as const }],
  }
  expect(week(p, '2026-12-23')).toMatchObject({ puzzles: 12, games: 2, active: 2, wins: 1, topWin: 2, rating: 80 })
  expect(week(EMPTY, '2026-12-23')).toMatchObject({ active: 0, rating: null })
})

test('время суток, сезон и праздники', () => {
  const at = (s: string) => new Date(s)
  expect(['06', '12', '18', '23', '03'].map((h) => phaseOf(at(`2026-05-05T${h}:00:00`)))).toEqual(['morning', 'day', 'evening', 'night', 'night'])
  expect(['01', '04', '07', '10', '12'].map((m) => seasonOf(at(`2026-${m}-05T12:00:00`)))).toEqual(['winter', 'spring', 'summer', 'autumn', 'winter'])
  expect(['2026-12-19', '2026-12-20', '2027-01-08', '2027-01-09', '2026-07-20', '2026-10-31'].map((d) => holidayOf(at(`${d}T12:00:00`)))).toEqual([null, 'newyear', 'newyear', null, 'chess', 'halloween'])
})

test('имя и просмотренные партии переживают сохранение, мусор отбрасывается', () => {
  expect(clean({ name: 'Анна', classics: { opera: true, bad: 1 } })).toMatchObject({ name: 'Анна', classics: { opera: true } })
  expect(clean({ name: 5, classics: [] })).toMatchObject({ name: '', classics: {} })
})
