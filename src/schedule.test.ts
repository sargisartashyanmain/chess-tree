import { describe, expect, it } from 'vitest'
import { dueItems, itemRecall, nextLine } from './due'
import { leaveTheory } from './gameReview'
import { fromChesscom, fromLichess, movesOf } from './games'
import { choose, levelFor } from './levels'
import { LESSONS } from './lessons'
import { dailyPlan } from './plan'
import { PUZZLES } from './puzzles'
import { addLine, leaves, parsePgn, pathMoves, removeLine, toPgn } from './repertoire'
import { addDays, nextReview, streak } from './schedule'
import { EMPTY, clean, fromFile, toFile } from './state'

const today = '2026-12-31'

describe('повторение', () => {
  it('верный ответ увеличивает промежуток, ошибка сбрасывает, раньше срока ничего не меняется', () => {
    let r = nextReview(undefined, true, today)
    expect(r).toEqual({ step: 0, due: '2027-01-01' })
    expect(nextReview(r, true, today)).toBe(r)
    r = nextReview(r, true, r.due)
    expect(r).toEqual({ step: 1, due: '2027-01-04' })
    expect(nextReview(r, false, today)).toEqual({ step: 0, due: '2027-01-01' })
    for (let i = 0; i < 20; i++) r = nextReview(r, true, r.due)
    expect(r.step).toBe(5)
  })

  it('серия считается по дням подряд, сегодняшний пропуск её не рвёт', () => {
    const days = { [addDays(today, -1)]: 1, [addDays(today, -2)]: 1, [addDays(today, -4)]: 1 }
    expect(streak(days, today)).toBe(2)
    expect(streak({ ...days, [today]: 1 }, today)).toBe(3)
    expect(streak({}, today)).toBe(0)
  })

  it('в очередь попадают изученное без даты, просроченное и ошибки, но не будущее', () => {
    const id = PUZZLES[0].id
    const p = {
      ...EMPTY,
      lessons: { 'evans/main': true as const, 'evans/be7': true as const, 'kq/1': true as const },
      puzzles: { [id]: 'fail' as const, 'нет-такой': 'fail' as const },
      reviews: { 'evans/be7': { step: 0, due: addDays(today, 1) } },
    }
    expect(dueItems(p, today).map((i) => i.key)).toEqual(['evans/main', `p:${id}`])
    const recall = itemRecall(p, dueItems(p, today)[0], '')!
    expect(recall.moves.length).toBeGreaterThan(8)
    expect(recall.start).toBe(0)
  })

  it('план на день ведёт к следующему варианту и считает сделанное', () => {
    expect(dailyPlan(EMPTY, today).map((x) => x.id)).toEqual(['puzzles', 'line', 'endgame'])
    const p = { ...EMPTY, days: { [today]: { puzzles: 9, lessons: 1, endgames: 0, reviews: 2, games: 0, drills: 0, rating: 1200 } } }
    expect(dailyPlan(p, today).map((x) => `${x.id} ${x.done}/${x.goal}`)).toEqual(['review 2/2', 'puzzles 5/5', 'line 1/1', 'endgame 0/1'])
    const all = Object.fromEntries(Object.values(LESSONS).flatMap((l) => l.keys.map((k) => [k, true as const])))
    expect(nextLine({ ...EMPTY, lessons: all })).toBeNull()
  })
})

describe('файл прогресса', () => {
  it('переносится без потерь, чужие и испорченные файлы не принимаются', () => {
    const p = clean({ rating: 1450, puzzles: { a: 'ok', b: 'странно' }, repertoire: { w: { '/e2e4/e7e5': 'центр', плохо: '' } }, games: [{ day: today, level: 3, result: 'win' }] })
    expect(p.puzzles).toEqual({ a: 'ok' })
    expect(p.repertoire.w).toEqual({ '/e2e4/e7e5': 'центр', '/e2e4': '' })
    expect(fromFile(toFile(p))).toEqual(p)
    expect(fromFile('{"rating":1}')).toBeNull()
    expect(fromFile('не json')).toBeNull()
    expect(clean(null)).toEqual(EMPTY)
  })
})

describe('разбор партий', () => {
  const left = (pgn: string, side: 'w' | 'b') => {
    const x = leaveTheory(movesOf(pgn)!, side)
    return x && [x.lesson.id, x.ply, x.expected.map((m) => m.san).sort().join()]
  }
  it('находит, где кончилась теория, и не выдумывает дебют по первым ходам', () => {
    expect(left('1. d4 d5 2. f4 e6', 'w')).toBeNull()
    expect(left('1. a3 e5', 'w')).toBeNull()
    expect(left('1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6', 'b')).toEqual(['caro-black', 7, 'Bf5'])
    expect(left('1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4', 'b')).toEqual(['caro-black', 7, ''])
  })
  it('читает ответы обоих сайтов', () => {
    const l = { id: 'x', variant: 'standard', createdAt: 0, winner: 'black', players: { white: { user: { name: 'Anna' } }, black: { aiLevel: 3 } }, moves: 'e4 e5' }
    expect(fromLichess(`${JSON.stringify(l)}\n${JSON.stringify({ ...l, variant: 'chess960' })}\n`, 'anna')).toMatchObject([{ side: 'w', result: 'loss', black: 'Stockfish 3' }])
    const c = { url: 'u', rules: 'chess', end_time: 0, pgn: '1. e4 {[%clk 0:01]} e5 1/2-1/2', white: { username: 'A', result: 'agreed' }, black: { username: 'B', result: 'agreed' } }
    expect(fromChesscom([c, { ...c, rules: 'bughouse' }], 'b')).toMatchObject([{ side: 'b', result: 'draw' }])
    expect(movesOf(c.pgn)!.map((m) => m.san)).toEqual(['e4', 'e5'])
    expect(movesOf('чепуха')).toBeNull()
  })
  it('уровень соперника растёт с рейтингом, без случайности выбирается лучший ход', () => {
    expect([400, 1200, 1900, 2500].map(levelFor)).toEqual([1, 2, 5, 7])
    expect(choose([{ uci: 'a', score: 10 }, { uci: 'b', score: 30 }], 0)).toBe('b')
  })
})

describe('репертуар', () => {
  const pgn = '[Event "x"]\n\n1. e4 {center} e5 (1... c5 2. Nf3 (2. c3 d5) 2... d6) (1... e6) 2. Nf3! $1 Nc6 {[%clk 0:01] конь} 3. Bb5 *'
  it('читает PGN с вариантами и заметками', () => {
    const { moves, bad } = parsePgn(pgn)
    expect(bad).toBeNull()
    expect(leaves(moves).map((p) => pathMoves(p).map((m) => m.san).join(' ')).sort()).toEqual(['e4 c5 Nf3 d6', 'e4 c5 c3 d5', 'e4 e5 Nf3 Nc6 Bb5', 'e4 e6'])
    expect(moves['/e2e4']).toBe('center')
    expect(moves['/e2e4/e7e5/g1f3/b8c6']).toBe('конь')
  })
  it('записанный файл читается обратно таким же', () => {
    const { moves } = parsePgn(pgn)
    expect(parsePgn(toPgn(moves, 'w')).moves).toEqual(moves)
    const lesson = LESSONS.queens.chapters.reduce((o, c) => addLine(o, c.moves, c.notes), {})
    expect(parsePgn(toPgn(lesson, 'w')).moves).toEqual(lesson)
  })
  it('ошибка в ветке не портит остальное, удаление убирает продолжение', () => {
    const { moves, bad } = parsePgn('1. d4 d5 (1... Qh4 2. (2. x) c4) 2. c4 e6')
    expect(bad).toBe('Qh4')
    expect(leaves(moves)).toEqual(['/d2d4/d7d5/c2c4/e7e6'])
    expect(Object.keys(removeLine(moves, '/d2d4/d7d5'))).toEqual(['/d2d4'])
  })
})
