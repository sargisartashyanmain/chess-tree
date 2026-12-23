import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { ENDGAMES } from './data/endgames'
import { GAMBITS } from './data/gambits'
import { OPENINGS } from './data/openings'
import { ENDGAME, MIDDLEGAME } from './data/themes'
import { parseLine } from './lines'
import { EMPTY } from './state'
import { EXAMPLES } from './data/examples'
import { describe as describeMove } from './describe'
import { LESSONS, chapterKey, fork } from './lessons'
import { PUZZLES, byTheme, pickPuzzle, puzzleMoves } from './puzzles'

describe('содержание', () => {
  it('варианты гамбитов легальны', () => {
    for (const g of GAMBITS)
      for (const l of g.lines) {
        const { moves } = parseLine(l.moves)
        expect(moves.length, `${g.id}/${l.id}`).toBeGreaterThan(7)
      }
  })

  it('в окончаниях позиция корректна и есть ходы', () => {
    for (const e of ENDGAMES) expect(new Chess(e.fen).moves().length, e.id).toBeGreaterThan(0)
  })

  it('решения задач легальны, последний ход за учеником, номера не повторяются', () => {
    for (const p of PUZZLES) expect(puzzleMoves(p).length % 2, p.id).toBe(0)
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length)
  })

  it('у каждого гамбита, приёма и окончания есть урок, каждый ход гамбита объяснён', () => {
    for (const x of [...GAMBITS, ...OPENINGS, ...ENDGAMES, ...MIDDLEGAME, ...ENDGAME]) expect(LESSONS[x.id]?.chapters.length, x.id).toBeGreaterThan(0)
    for (const g of [...GAMBITS, ...OPENINGS])
      for (const c of LESSONS[g.id].chapters) c.notes.forEach((n, i) => expect(n, `${g.id}/${c.id} ход ${i + 1}`).toBeTruthy())
  })

  it('в каждом гамбите разобраны принятие, отказ, контригра или ловушки и другой дебют', () => {
    for (const g of GAMBITS) {
      const { chapters } = LESSONS[g.id]
      expect([...LESSONS[g.id].keys].sort()).toEqual(chapters.map((c) => chapterKey(LESSONS[g.id], c)).sort())
      const groups = new Set(chapters.map((c) => c.group))
      for (const x of ['accept', 'decline', 'counter', 'other'] as const) expect(groups.has(x) || (x === 'counter' && groups.has('trap')), `${g.id}: ${x}`).toBe(true)
      expect(new Set(chapters.map((c) => c.id)).size, g.id).toBe(chapters.length)
      expect(new Set(chapters.map((c) => c.moves.map((m) => m.lan).join())).size, g.id).toBe(chapters.length)
      for (const c of chapters) expect(fork(LESSONS[g.id], c), `${g.id}/${c.id}`).toBeLessThanOrEqual(c.moves.length)
    }
  })

  it('варианты обычных дебютов разные, ключи совпадают с частями урока', () => {
    for (const o of OPENINGS) {
      const { chapters, keys } = LESSONS[o.id]
      expect([...keys].sort()).toEqual(chapters.map((c) => chapterKey(LESSONS[o.id], c)).sort())
      expect(chapters[0].id).toBe(o.lines[0].id)
      expect(new Set(chapters.map((c) => c.moves.map((m) => m.lan).join())).size, o.id).toBe(chapters.length)
      for (const c of chapters) expect(c.side, c.id).toBe(o.side)
    }
  })

  it('описывает ход по тому, что видно на доске', () => {
    const say = (fen: string | undefined, san: string) => describeMove(new Chess(fen).move(san))
    expect(say('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Nf3')).toBe('Конь идёт на f3 и нападает на пешку e5.')
    expect(say('r1bqkbnr/pppp1ppp/2n5/8/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 4', 'Qxf7#')).toBe('Ферзь ставит мат.')
    expect(say('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'exd6')).toBe('Пешка берёт пешку на d5.')
  })

  it('примеры из уроков не попадают в задачи', () => {
    const ids = new Set(PUZZLES.map((p) => p.id))
    for (const e of Object.values(EXAMPLES).flat()) expect(ids.has(e.puzzle)).toBe(false)
  })

  it('в каждой теме достаточно задач', () => {
    for (const t of [...MIDDLEGAME, ...ENDGAME, ...[...GAMBITS, ...OPENINGS].map((g) => ({ id: `gambit-${g.id}` }))]) expect(byTheme(t.id).length, t.id).toBeGreaterThanOrEqual(10)
  })

  it('подбирает новую задачу, а потом возвращается к ошибкам', () => {
    const pool = PUZZLES.slice(0, 3)
    const base = EMPTY
    const [a, b, c] = pool.map((p) => p.id)
    expect(pickPuzzle(pool, { ...base, puzzles: { [a]: 'ok', [b]: 'fail' } })!.id).toBe(c)
    expect(pickPuzzle(pool, { ...base, puzzles: { [a]: 'ok', [b]: 'fail', [c]: 'ok' } })!.id).toBe(b)
    expect(pickPuzzle([], { ...base, puzzles: {} })).toBeNull()
  })
})
