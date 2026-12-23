import type { Side } from './state'
import { pieceAt } from './vision'

/** Планы сторон: куда идёт каждая фигура. Без буквы — пешка. Путь начинается с её исходного поля. */
const PLANS: Record<string, Record<Side, string>> = {
  evans: { w: 'c2-c3 d2-d4 Ke1-g1 Bc1-a3 Qd1-b3', b: 'd7-d5 Ng8-e7 Ke8-g8' },
  kings: { w: 'Ng1-f3 Bf1-c4 d2-d4 Ke1-g1', b: 'g7-g5 d7-d5 Ng8-f6' },
  scotch: { w: 'Bf1-c4 e2-e4-e5 Ke1-g1', b: 'Ng8-f6 d7-d5' },
  danish: { w: 'Bf1-c4 Bc1-b2 Ng1-f3', b: 'd7-d5 Ng8-f6' },
  morra: { w: 'Nb1-c3 Ng1-f3 Bf1-c4 Ke1-g1 Qd1-e2 Rf1-d1 Ra1-c1', b: 'Nb8-c6 d7-d6 e7-e6 Ng8-f6 Bf8-e7' },
  queens: { w: 'Ng1-f3 e2-e3-e4 Bf1-c4 Ke1-g1 Nb1-c3', b: 'e7-e6 c7-c5 Ng8-f6' },
  benko: { b: 'g7-g6 Bf8-g7 d7-d6 Ke8-g8 Qd8-a5 Rf8-b8', w: 'Nb1-c3 Ng1-f3 e2-e4-e5' },
  budapest: { b: 'Ng8-f6-g4-e5 Nb8-c6 Bf8-c5 Ke8-g8 Rf8-e8', w: 'Ng1-f3 e2-e3 Bf1-e2 Nb1-c3-d5' },
  marshall: { b: 'c7-c6 Bf8-e7-d6 Qd8-h4-h3 Bc8-g4 Ra8-e8', w: 'd2-d4 g2-g3 Bc1-e3 Nb1-d2' },
  italian: { w: 'Bf1-c4-b3 c2-c3 d2-d3-d4 Ke1-g1 Rf1-e1 Nb1-d2-f1-g3', b: 'Ng8-f6 Bf8-c5-a7 d7-d6-d5 Ke8-g8' },
  'sicilian-black': { b: 'a7-a6 e7-e5 Bf8-e7 Ke8-g8 b7-b5 Ra8-c8', w: 'Nb1-c3 Bc1-e3 f2-f4 g2-g4' },
  'french-black': { b: 'c7-c5 Nb8-c6 Qd8-b6 f7-f6', w: 'e2-e4-e5 c2-c3 Ng1-f3 Bf1-d3' },
  'caro-black': { b: 'Bc8-f5 e7-e6 Nb8-d7 Ng8-f6 c7-c6-c5', w: 'Nb1-c3 Ng1-f3 e2-e4-e5' },
}

export interface Step {
  piece: string
  /** Поля, которые осталось пройти, начиная с того, где фигура стоит. У сделанного — одно последнее. */
  path: string[]
  done: boolean
  castle: boolean
}

export const planOf = (id: string, side: Side) =>
  (PLANS[id]?.[side] ?? '').split(' ').filter(Boolean).map((x) => {
    const piece = /^[A-Z]/.test(x) ? x[0] : 'P'
    return { piece, path: (piece === 'P' ? x : x.slice(1)).split('-') }
  })

/** Что из плана уже сделано, а что впереди. Фигура ушла в сторону или разменяна — пункта больше нет. */
export function planAt(id: string, side: Side, fen: string): Step[] {
  return planOf(id, side).flatMap(({ piece, path }) => {
    const at = path.findLastIndex((s) => pieceAt(fen, s) === side + piece)
    if (at < 0) return []
    return [{ piece, path: path.slice(at), done: at === path.length - 1, castle: piece === 'K' }]
  })
}
