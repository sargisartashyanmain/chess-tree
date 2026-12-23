import type { Move } from 'chess.js'
import { t } from './i18n'
import { usePieces } from './pieces'

/** Фигура в записи хода. Всегда светлая, чтобы её было видно на тёмном фоне. */
export function PieceIcon({ piece }: { piece: string }) {
  const pieces = usePieces()
  return (
    <span className="icon" aria-hidden="true">
      {pieces[`w${piece.toUpperCase()}`]?.()}
    </span>
  )
}

const NAMES: Record<string, string> = { p: t('пешка'), n: t('конь'), b: t('слон'), r: t('ладья'), q: t('ферзь'), k: t('король') }
export const pieceName = (type: string) => NAMES[type.toLowerCase()]

export function moveName(move: Move) {
  const parts = [`${pieceName(move.piece)} ${move.from} – ${move.to}`]
  if (move.captured) parts.push(t('взятие'))
  if (move.promotion) parts.push(`${t('превращение')}: ${pieceName(move.promotion)}`)
  if (move.san.endsWith('#')) parts.push(t('мат'))
  else if (move.san.endsWith('+')) parts.push(t('шах'))
  return parts.join(', ')
}

/** Запись хода с рисунком фигуры вместо буквы. short — без рисунка, когда фигура понятна из контекста. */
export function San({ move, short = false }: { move: Move; short?: boolean }) {
  const castling = move.san.startsWith('O-O')
  const text = castling
    ? move.san.replaceAll('O', '0').replaceAll('-', '–')
    : move.piece === 'p' ? move.san : move.san.slice(1)
  const [body, promo] = text.split('=')
  return (
    <span className="san">
      {!short && !castling && move.piece !== 'p' && <PieceIcon piece={move.piece} />}
      {body.replace('x', '×')}
      {promo && <><PieceIcon piece={promo[0]} />{promo.slice(1)}</>}
    </span>
  )
}
