import type { Move } from 'chess.js'
import { movesFor } from './tree'

export const EMPTY_BOARD = '8/8/8/8/8/8/8/8 w - - 0 1'
export const SQUARES = Array.from({ length: 64 }, (_, i) => `${'abcdefgh'[i % 8]}${8 - Math.floor(i / 8)}`)

/** Все шахи и взятия стороны, чей ход. Превращения одной пешки считаем одним ходом. */
export function forcing(fen: string): string[] {
  return [...new Set(movesFor(fen).filter((m) => m.captured || /[+#]/.test(m.san)).map((m) => m.from + m.to))]
}

/** Что стоит на поле: «wN», «bP» или пустая строка. */
export function pieceAt(fen: string, square: string): string {
  const row = fen.split(' ')[0].split('/')[8 - Number(square[1])]
  const cells = [...row].flatMap((c) => (/\d/.test(c) ? Array<string>(Number(c)).fill('') : [c]))
  const c = cells[square.charCodeAt(0) - 97]
  return c ? (c < 'a' ? 'w' : 'b') + c.toUpperCase() : ''
}

/** О каком поле спросить: чаще о тех, где что-то менялось, иначе хватает памяти о начальной позиции. */
export function askSquare(moves: Move[], skip: string, random = Math.random): string {
  const touched = [...new Set(moves.flatMap((m) => [m.to, m.from]))].filter((s) => s !== skip)
  const pool = touched.length && random() < 0.8 ? touched : SQUARES.filter((s) => s !== skip)
  return pool[Math.floor(random() * pool.length)]
}
