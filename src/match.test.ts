import { expect, test } from 'vitest'
import { scoreOf, catchUp, cleanMatch, flag, newMatch, play, rematch, ticking, turnOf, type Match } from './match'

const TIME = { base: 60_000, inc: 2000 }
const after = (m: Match, ...moves: string[]) => moves.reduce((x, lan) => play(x, lan)!, m)

test('ходы, очередь и мат', () => {
  const m = after(newMatch('w', TIME), 'f2f3', 'e7e5', 'g2g4')
  expect(turnOf(m)).toBe('b')
  expect(play(m, 'e5e2')).toBeNull()
  const mate = play(m, 'd8h4', 5000)!
  expect(mate.result).toEqual({ winner: 'b', reason: 'board' })
  expect(mate.left.b).toBe(5000)
  expect(play(mate, 'a2a3')).toBeNull()
})

test('часы идут после первых ходов, реванш меняет цвета', () => {
  const m = after(newMatch('w', TIME), 'e2e4')
  expect(ticking(m)).toBe(false)
  expect(ticking(after(m, 'e7e5'))).toBe(true)
  expect(ticking(after(newMatch('w', null), 'e2e4', 'e7e5'))).toBe(false)
  expect(rematch(m)).toMatchObject({ round: 2, hostSide: 'b', moves: [], result: null })
})

test('просрочка: поражение', () => {
  expect(flag(newMatch('w', TIME), 'w').result).toEqual({ winner: 'b', reason: 'time' })
})

test('чужие данные: невозможное не принимаем', () => {
  const m = after(newMatch('b', TIME), 'e2e4', 'c7c5')
  expect(cleanMatch(JSON.parse(JSON.stringify(m)))).toEqual(m)
  expect(cleanMatch({ ...m, moves: ['e2e5'] })).toBeNull()
  expect(cleanMatch({ ...m, moves: ['e2e5', 'e7e5'] })).toBeNull()
  expect(cleanMatch({ ...m, moves: [{}] })).toBeNull()
  expect(cleanMatch({ ...m, left: { w: NaN, b: 1 } })).toBeNull()
  expect(cleanMatch({ ...m, result: { winner: 'w', reason: '<b>' } })!.result).toBeNull()
  expect(cleanMatch(null)).toBeNull()
})

test('после обрыва хозяин принимает только один пропавший ход гостя и сдачу', () => {
  const host = after(newMatch('w', TIME), 'e2e4')
  expect(catchUp(host, after(host, 'e7e5')).moves).toEqual(['e2e4', 'e7e5'])
  expect(catchUp(host, after(host, 'e7e5', 'g1f3'))).toBe(host)
  expect(catchUp(host, after(newMatch('w', TIME), 'd2d4', 'd7d5'))).toBe(host)
  expect(catchUp(host, { ...host, result: { winner: 'w', reason: 'resign' } }).result?.winner).toBe('w')
  // Себе победу гость приписать не может.
  expect(catchUp(host, { ...host, result: { winner: 'b', reason: 'resign' } }).result).toBeNull()
  expect(catchUp(host, null)).toBe(host)
})

test('партия с дебюта: часы ждут по ходу от каждого, реванш повторяет дебют и ведёт счёт', () => {
  const m = newMatch('w', TIME, 1, ['e2e4', 'c7c5'])
  expect(ticking(m)).toBe(false)
  expect(ticking(after(m, 'g1f3', 'd7d6'))).toBe(true)
  expect(cleanMatch(JSON.parse(JSON.stringify(m)))).toEqual(m)
  const lost = { ...m, result: { winner: 'b' as const, reason: 'resign' as const } }
  expect(scoreOf(lost)).toEqual({ host: 0, guest: 1 })
  const second = rematch(lost)
  expect(second).toMatchObject({ hostSide: 'b', moves: ['e2e4', 'c7c5'], start: 2, score: { host: 0, guest: 1 } })
  expect(scoreOf({ ...second, result: { winner: null, reason: 'agreed' } })).toEqual({ host: 0.5, guest: 1.5 })
  expect(cleanMatch({ ...m, start: 7, score: 'x' })).toMatchObject({ start: 0, score: { host: 0, guest: 0 } })
})
