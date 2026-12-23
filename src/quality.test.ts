import { Chess } from 'chess.js'
import { expect, test } from 'vitest'
import { classify, inBook, isSacrifice, type Facts } from './classify'

const play = (fen: string, san: string) => new Chess(fen).move(san)
const QUIET = '4k3/8/8/8/8/8/4P3/R3K2R w KQ - 0 1'
const grade = (f: Partial<Facts>) => classify({ move: play(QUIET, 'Rb1'), best: 60, second: 58, mine: 60, top: false, ...f })

test('качество по потере шансов', () => {
  expect(grade({ top: true })).toBe('best')
  expect(grade({ mine: 59 })).toBe('excellent')
  expect(grade({ mine: 56 })).toBe('good')
  expect(grade({ mine: 52 })).toBe('inaccuracy')
  expect(grade({ mine: 48 })).toBe('mistake')
  expect(grade({ mine: 20 })).toBe('blunder')
  expect(grade({ best: 90, mine: 55 })).toBe('miss')
  expect(grade({ best: 90, mine: 10 })).toBe('blunder')
})

test('единственный сильный ход, но не простой отбор фигуры', () => {
  expect(grade({ top: true, second: 30 })).toBe('great')
  const recapture = '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1'
  const move = play(recapture, 'exd5')
  const previous = { ...move, to: 'd5' } as Facts['previous']
  expect(grade({ move, previous, top: true, second: 30 })).toBe('best')
})

test('жертва: фигуру отдают сами, а не теряют', () => {
  // Bxh7+ — слон за пешку.
  const greek = 'rnbq1rk1/pppnbppp/4p3/3pP3/3P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1'
  expect(isSacrifice(play(greek, 'Bxh7+'))).toBe(true)
  expect(isSacrifice(play(greek, 'O-O'))).toBe(false)
  expect(classify({ move: play(greek, 'Bxh7+'), best: 70, second: 60, mine: 70, top: true })).toBe('brilliant')
  // Размен ферзей и взятие без ответа — не жертвы.
  expect(isSacrifice(play('3qk3/8/8/8/8/8/8/3QK3 w - - 0 1', 'Qxd8+'))).toBe(false)
  // Конь уже был под боем: другой ход его не «жертвует».
  expect(isSacrifice(play('4k3/8/8/2p5/3N4/8/P7/4K3 w - - 0 1', 'a3'))).toBe(false)
  expect(isSacrifice(play('4k3/8/8/2p5/8/5N2/P7/4K3 w - - 0 1', 'Nd4'))).toBe(true)
})

test('теория: ходы из уроков, но не слабые', () => {
  const e4 = play(new Chess().fen(), 'e4')
  expect(inBook(e4)).toBe(true)
  expect(classify({ move: e4, best: 53, second: 52, mine: 52, top: false })).toBe('book')
  expect(classify({ move: e4, best: 80, second: 52, mine: 50, top: false })).toBe('miss')
  expect(inBook(play(new Chess().fen(), 'h4'))).toBe(false)
})
