import { Chess } from 'chess.js'
import { expect, test } from 'vitest'
import { BRANCHES, GAME, NOTES, film } from '../src/opera'

test('партия на главной: ходы, ветки и места фигур сходятся с правилами', () => {
  const { moves, frames } = film()
  expect(moves.at(-1).san).toBe('Rd8#')
  for (const [at, line] of Object.entries(BRANCHES)) {
    const chess = new Chess(moves[at].before)
    for (const san of line) expect(chess.move(san).san, `${at}: ${san}`).toBe(san)
    expect(line[0]).not.toBe(GAME[at])
  }
  for (const at of Object.keys(NOTES)) expect(moves[at]).toBeDefined()
  moves.forEach((m, i) => {
    const real = new Chess(m.after).board().flat().filter(Boolean).map((p) => p.square + p.color + p.type.toUpperCase()).sort()
    expect(frames[i + 1].filter((a) => !a.gone).map((a) => a.at + a.code).sort()).toEqual(real)
  })
})
