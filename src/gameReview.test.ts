import { Chess } from 'chess.js'
import { expect, test } from 'vitest'
import { judge } from './gameReview'
import type { Candidate } from './levels'

/** Вместо движка: быстрый расчёт ошибается, долгий видит правду. */
test('спорный ход считается второй раз, и верим долгому расчёту', async () => {
  const chess = new Chess()
  for (const m of ['a3', 'e5', 'h3']) chess.move(m)
  const moves = chess.history({ verbose: true })
  const asked: number[] = []
  const parts: number[] = []
  const topMoves = async (fens: string[], _: number, ms: number, onEach: (i: number, list: Candidate[]) => void) => {
    // Ответы приходят не по порядку.
    for (const i of [...fens.keys()].reverse()) {
      asked.push(ms)
      const quick = fens[i] === moves[0].after && ms < 1000
      onEach(i, [{ uci: new Chess(fens[i]).moves({ verbose: true }).at(-1)!.lan, score: quick ? 400 : 0 }])
    }
  }
  const judged = await judge(moves, { size: 3, topMoves }, (part) => parts.push(part))
  expect(judged).toHaveLength(3)
  // Быстрый расчёт считал a3 грубой ошибкой, долгий — нет. Человек видит только итог.
  expect(judged[0].drop).toBe(0)
  expect(asked.filter((ms) => ms > 1000).length).toBeGreaterThan(0)
  // Доля готового только растёт и доходит до конца.
  expect(parts).toEqual([...parts].sort((a, b) => a - b))
  expect(parts.at(-1)).toBe(1)
})
