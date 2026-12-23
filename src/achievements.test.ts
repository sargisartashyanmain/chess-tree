import { expect, test } from 'vitest'
import { achievements, earned, longestStreak } from './achievements'
import { EMPTY, clean } from './state'

test('в начале наград нет, а первая задача даёт первую', () => {
  expect(earned(achievements(EMPTY))).toEqual([])
  expect(earned(achievements({ ...EMPTY, puzzles: { a: 'ok', b: 'fail' } })).map((a) => a.id)).toEqual(['first'])
})
test('серия считается через границу месяца и рвётся на пропуске', () => {
  expect(longestStreak({ '2026-11-29': 1, '2026-11-30': 1, '2026-12-01': 1, '2026-12-03': 1 })).toBe(3)
  expect(longestStreak({})).toBe(0)
})
test('старый прогресс без новых полей читается, испорченные ошибки отбрасываются', () => {
  const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  const p = clean({ rating: 1400, days: { '2026-12-01': { puzzles: 3, rating: 1400 } }, mistakes: { a: { fen, played: 'f2f3', best: 'e2e4', day: '2026-12-01' }, b: { fen: '<b>', played: 'x', best: 'y', day: '' } }, vision: { coords: 12, checks: 'x' } })
  expect(p.days['2026-12-01'].drills).toBe(0)
  expect(Object.keys(p.mistakes)).toEqual(['a'])
  expect(p.mistakes.a.last).toBe('')
  expect(p.vision).toEqual({ coords: 12, checks: 0, blind: 0 })
})
