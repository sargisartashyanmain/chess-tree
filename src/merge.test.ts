import { expect, test } from 'vitest'
import { merge, same } from './merge'
import { EMPTY, clean, type Progress } from './state'

const D = '2026-12-23'
const day = (puzzles: number, rating = 1300) => ({ puzzles, lessons: 0, endgames: 0, reviews: 0, games: 0, drills: 0, rating })
const make = (x: Partial<Progress>) => clean({ ...EMPTY, ...x })
const base = make({
  rating: 1300, rated: 10, puzzles: { a: 'ok', b: 'fail' }, lessons: { l1: true }, days: { [D]: day(4) }, blitz: 9,
  marks: { x: 'done' }, reviews: { r: { step: 1, due: D } }, games: [{ day: D, level: 1, result: 'win' }], repertoire: { w: { '/e2e4': 'центр' }, b: {} }, name: 'Анна',
})

test('менял один — берём его целиком, даже если он всё стёр', () => {
  const next = make({ ...base, rating: 1320, rated: 11, puzzles: { ...base.puzzles, c: 'ok' }, marks: {} })
  expect(same(merge(base, next, base), next)).toBe(true)
  expect(same(merge(base, base, next), next)).toBe(true)
  expect(same(merge(base, EMPTY, base), EMPTY)).toBe(true)
  expect(same(merge(base, next, next), next)).toBe(true)
})

test('занимались на двух устройствах: ничего не теряется и не удваивается', () => {
  const phone = make({ ...base, rating: 1320, rated: 12, puzzles: { ...base.puzzles, b: 'ok', c: 'ok' }, days: { [D]: day(6, 1320) }, games: [...base.games, { day: D, level: 1, result: 'win' }], blitz: 12 })
  const laptop = make({ ...base, rating: 1290, rated: 11, puzzles: { ...base.puzzles, d: 'fail' }, lessons: { l1: true, l2: true }, days: { [D]: day(5, 1290) }, games: [...base.games, { day: D, level: 2, result: 'loss' }], blitz: 10, marks: {}, repertoire: { w: { '/e2e4': 'центр', '/e2e4/e7e5': '' }, b: {} } })
  for (const both of [merge(base, phone, laptop), merge(base, laptop, phone)]) {
    expect(both.rating).toBe(1310)
    expect(both.rated).toBe(13)
    expect(both.puzzles).toEqual({ a: 'ok', b: 'ok', c: 'ok', d: 'fail' })
    expect(both.lessons).toEqual({ l1: true, l2: true })
    expect(both.days[D].puzzles).toBe(7)
    expect(both.games).toHaveLength(3)
    expect(both.blitz).toBe(12)
    expect(both.marks).toEqual({})
    expect(both.repertoire.w).toEqual({ '/e2e4': 'центр', '/e2e4/e7e5': '' })
  }
})

test('первый вход: прогресс браузера складывается с аккаунтом, рейтинг берём там, где решено больше', () => {
  const guest = make({ rating: 1500, rated: 3, puzzles: { z: 'ok' }, days: { [D]: day(3, 1500) } })
  const all = merge(EMPTY, guest, base)
  expect(all.rating).toBe(1300)
  expect(all.puzzles).toEqual({ a: 'ok', b: 'fail', z: 'ok' })
  expect(all.days[D].puzzles).toBe(7)
  expect(all.name).toBe('Анна')
  expect(same(merge(EMPTY, guest, EMPTY), guest)).toBe(true)
})

test('тест рейтинга важнее задач, решённых в это время на другом устройстве', () => {
  const tested = make({ ...base, rating: 1700, rated: 12, test: { rating: 1700, error: 90, solved: 9, weak: null } })
  const solved = make({ ...base, rating: 1310, rated: 11 })
  expect(merge(base, solved, tested).rating).toBe(1700)
  expect(merge(base, tested, solved).rating).toBe(1700)
})
