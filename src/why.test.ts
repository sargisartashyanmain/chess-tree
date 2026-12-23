import { Chess } from 'chess.js'
import { expect, test } from 'vitest'
import { why } from './why'

const at = (fen: string, san: string) => new Chess(fen).move(san)
const line = (...sans: string[]) => {
  const chess = new Chess()
  return sans.map((s) => chess.move(s))
}

test('мат в ответ', () => {
  const [, , g4, mate] = line('f3', 'e5', 'g4', 'Qh4#')
  expect(why(g4, mate, null).punish).toBe('Сразу следует мат.')
})
test('фигура встала под удар без защиты', () => {
  const [, , , , ng5, take] = line('e4', 'e5', 'Nf3', 'Nc6', 'Ng5', 'Qxg5')
  expect(why(ng5, take, null).punish).toBe('Конь на g5 стоит без защиты и просто теряется.')
})
test('ход снял защиту', () => {
  // Конь c3 защищал пешку e4.
  const [, , , , move, take] = line('e4', 'Nf6', 'Nc3', 'd6', 'Nb1', 'Nxe4')
  expect(why(move, take, null).punish).toBe('Ход снимает защиту с e4: теперь теряется пешка.')
})
test('угроза осталась без ответа', () => {
  const [, , , , move, take] = line('e4', 'd5', 'a3', 'a6', 'h3', 'dxe4')
  expect(why(move, take, null).punish).toBe('Угроза осталась без ответа: теряется пешка на e4.')
})
test('ровный размен не называем потерей', () => {
  const [, , , takes, , back] = line('e4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6')
  expect(why(takes, back, null).punish).not.toMatch(/теряется/)
  const [, , take, retake] = line('e4', 'd5', 'exd5', 'Qxd5')
  expect(why(take, retake, null).punish).toBe('')
})
test('упущенный мат и выигрыш фигуры', () => {
  const fen = '6k1/5ppp/8/3n4/8/8/5PPP/3R2K1 w - - 0 1'
  expect(why(at(fen, 'h3'), null, at(fen, 'Rxd5')).missed).toBe('Можно было выиграть материал: конь на d5.')
  const mate = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'
  expect(why(at(mate, 'h3'), null, at(mate, 'Rd8#')).missed).toBe('Здесь был мат в один ход.')
})
