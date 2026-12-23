import { Chess } from 'chess.js'
import { expect, test } from 'vitest'
import { moveSounds } from './sound'

const sounds = (fen: string, san: string) => moveSounds(new Chess(fen).move(san))

test('звук хода: стук, взятие, рокировка, шах, превращение', () => {
  expect(sounds('4k3/8/8/8/8/8/4P3/R3K2R w KQ - 0 1', 'e4')).toEqual(['move'])
  expect(sounds('4k3/8/8/8/8/8/4P3/R3K2R w KQ - 0 1', 'O-O')).toEqual(['castle'])
  expect(sounds('4k3/8/8/8/8/8/4P3/R3K2R w KQ - 0 1', 'Ra8+')).toEqual(['move', 'check'])
  expect(sounds('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'exd5')).toEqual(['capture'])
  expect(sounds('8/P7/8/8/8/k7/8/4K3 w - - 0 1', 'a8=N')).toEqual(['move', 'promotion'])
})
