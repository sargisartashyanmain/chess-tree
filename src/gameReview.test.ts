import { Chess } from 'chess.js'
import { expect, test } from 'vitest'
import { judge, type Judged } from './gameReview'
import type { Candidate } from './levels'

/** Вместо движка: быстрый расчёт ошибается, долгий видит правду. */
test('спорный ход считается второй раз, и верим долгому расчёту', async () => {
  const chess = new Chess()
  for (const m of ['a3', 'e5', 'h3']) chess.move(m)
  const moves = chess.history({ verbose: true })
  const asked: number[] = []
  const steps: [Judged[], boolean][] = []
  const topMoves = async (fens: string[], _: number, ms: number, onEach: (i: number, list: Candidate[]) => void) => {
    // Ответы приходят не по порядку.
    for (const i of [...fens.keys()].reverse()) {
      asked.push(ms)
      const quick = fens[i] === moves[0].after && ms < 1000
      onEach(i, [{ uci: new Chess(fens[i]).moves({ verbose: true }).at(-1)!.lan, score: quick ? 400 : 0 }])
    }
  }
  await judge(moves, { size: 3, topMoves }, (list, done) => steps.push([list, done]))
  expect(steps.at(-1)![1]).toBe(true)
  expect(steps.slice(0, -1).every(([, done]) => !done)).toBe(true)
  // Быстрый расчёт считал a3 грубой ошибкой, долгий — нет.
  expect(steps.at(-2)![0][0].quality).toBe('blunder')
  expect(steps.at(-1)![0][0].drop).toBe(0)
  expect(steps.at(-1)![0]).toHaveLength(3)
  expect(asked.filter((ms) => ms > 1000).length).toBeGreaterThan(0)
})
