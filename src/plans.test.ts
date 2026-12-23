import { Chess } from 'chess.js'
import { expect, test } from 'vitest'
import { control, paint } from './heat'
import { bestMoment, type Judged } from './gameReview'
import { LESSONS, diagram } from './lessons'
import { planAt, planOf } from './plans'
import { TEMPERS } from './temper'
import { pieceAt } from './vision'

const START = new Chess().fen()
const books = Object.values(LESSONS).filter((l) => l.section === 'gambits')

/** Может ли фигура так ходить на пустой доске. */
function reaches(piece: string, a: string, b: string, side: 'w' | 'b') {
  const dx = Math.abs(a.charCodeAt(0) - b.charCodeAt(0))
  const up = (Number(b[1]) - Number(a[1])) * (side === 'w' ? 1 : -1)
  const dy = Math.abs(up)
  if (piece === 'P') return dx === 0 && (up === 1 || (up === 2 && a[1] === (side === 'w' ? '2' : '7')))
  if (piece === 'N') return dx * dy === 2
  if (piece === 'B') return dx === dy && dx > 0
  if (piece === 'R') return (dx === 0) !== (dy === 0)
  if (piece === 'Q') return dx === dy || dx === 0 || dy === 0
  return dy === 0 && dx === 2
}

test('у каждого дебюта есть характер и план обеих сторон', () => {
  for (const l of books) {
    expect(TEMPERS[l.id], l.id).toBeDefined()
    for (const side of ['w', 'b'] as const) {
      expect(planOf(l.id, side).length, l.id).toBeGreaterThan(1)
      for (const { piece, path } of planOf(l.id, side)) {
        // Ладью, вставшую на f1 рокировкой, ведём оттуда.
        if (!(piece === 'R' && /^f/.test(path[0]))) expect(pieceAt(START, path[0]), `${l.id} ${path}`).toBe(side + piece)
        path.slice(1).forEach((to, i) => expect(reaches(piece, path[i], to, side), `${l.id} ${piece} ${path[i]}-${to}`).toBe(true))
      }
    }
    // В главной позиции дебюта ещё есть что делать.
    expect(planAt(l.id, diagram(l).side, diagram(l).fen).some((s) => !s.done), l.id).toBe(true)
  }
  expect(Object.keys(TEMPERS).sort()).toEqual(books.map((l) => l.id).sort())
})

test('планы не расходятся с уроками: почти всё из них хоть раз сыграно в вариантах', () => {
  const never: string[] = []
  let total = 0
  for (const l of books) for (const side of ['w', 'b'] as const) for (const { piece, path } of planOf(l.id, side)) {
    total++
    if (!l.chapters.some((c) => c.moves.some((m) => pieceAt(m.after, path.at(-1)!) === side + piece))) never.push(`${l.id} ${side} ${piece}${path.join('-')}`)
  }
  expect(never.length / total).toBeLessThan(0.15)
})

test('план сокращается, когда фигура прошла часть пути, и отмечается в конце', () => {
  const chess = new Chess()
  const knight = () => planAt('italian', 'w', chess.fen()).find((s) => s.piece === 'N')
  expect(knight()?.path).toEqual(['b1', 'd2', 'f1', 'g3'])
  chess.move('d3'); chess.move('e5'); chess.move('Nd2'); chess.move('d6')
  expect(knight()?.path).toEqual(['d2', 'f1', 'g3'])
  chess.move('Nb3')
  expect(knight()).toBeUndefined()
})

test('карта полей считает защитников и нападающих', () => {
  const held = control(START)
  expect(held.f3).toEqual([3, 0])
  expect(held.d7).toEqual([0, 4])
  expect(held.e4).toEqual([0, 0])
  expect(paint(held.e4)).toBeNull()
  // Доска без королей тоже не роняет страницу.
  expect(control('8/8/8/3Q4/8/8/8/8 w - - 0 1').d8).toEqual([1, 0])
})

test('лучший момент: жертва важнее мата, чужие ходы не в счёт', () => {
  const chess = new Chess()
  for (const m of ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#']) chess.move(m)
  const moves = chess.history({ verbose: true })
  const judged = (...q: Judged['quality'][]) => q.map((quality) => ({ quality, drop: quality === 'blunder' ? 60 : 0, white: 50, score: 0, better: null, reply: null, lost: false }))
  expect(bestMoment(moves, judged('book', 'book', 'good', 'good', 'good', 'blunder', 'best'), 'w')).toEqual({ index: 6, why: 'mate' })
  expect(bestMoment(moves, judged('book', 'book', 'brilliant', 'good', 'good', 'blunder', 'best'), 'w')).toEqual({ index: 2, why: 'brilliant' })
  expect(bestMoment(moves, judged('book', 'book', 'mistake', 'best', 'good', 'blunder', 'best'), 'b')).toEqual({ index: 3, why: 'punish' })
  expect(bestMoment(moves, judged('book', 'great', 'good', 'good', 'good', 'good', 'good'), 'b')).toEqual({ index: 1, why: 'great' })
  expect(bestMoment(moves.slice(0, 4), judged('good', 'good', 'best', 'good'), 'w')).toBeNull()
})
