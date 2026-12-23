import { Chess } from 'chess.js'
import { expect, test } from 'vitest'
import { CHARACTERS, bookMove, flavour, liking } from './characters'
import { LEVELS } from './levels'
import { LESSONS } from './lessons'

test('у каждого уровня свой соперник, а его дебюты есть на сайте', () => {
  expect(CHARACTERS).toHaveLength(LEVELS.length)
  for (const c of CHARACTERS) for (const id of [...c.openings.w, ...c.openings.b]) expect(LESSONS[id]?.section, id).toBe('gambits')
})
test('играет любимый дебют и умолкает, когда партия ушла из него', () => {
  const marco = CHARACTERS[2]
  expect(['e2e4', 'd2d4']).toContain(bookMove(marco, 'w', []))
  const odd = new Chess().move('a4')
  expect(bookMove(marco, 'b', [odd])).toBeNull()
  expect(bookMove(CHARACTERS[6], 'w', [])).toBeNull()
})
test('вкус меняет оценку обычных ходов, но не мата', () => {
  const chess = new Chess('6k1/5ppp/8/8/8/8/5PPP/R2Q2K1 w - - 0 1')
  expect(liking({ check: 50 }, chess.move('Qd8#'))).toBe(50)
  const list = flavour({ ...CHARACTERS[0] }, '6k1/5ppp/8/8/8/8/5PPP/R2Q2K1 w - - 0 1', [{ uci: 'd1d8', score: 100_000 }, { uci: 'd1d2', score: 10 }])
  expect(list[0].score).toBe(100_000)
  expect(list[1].score).toBe(100)
})
