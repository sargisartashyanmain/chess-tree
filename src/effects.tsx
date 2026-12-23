import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Move } from 'chess.js'
import { lively } from './look'
import { usePieces } from './pieces'
import type { Quality } from './quality'
import { SQUARES, pieceAt } from './vision'

/** Ход, который только что сыграли. При возврате и прыжках по партии эффектов нет. */
export function useForward(fen: string, lastMove?: Move): Move | null {
  const before = useRef(fen)
  const [move, setMove] = useState<Move | null>(null)
  useEffect(() => {
    const previous = before.current
    before.current = fen
    if (previous === fen) return
    setMove(lastMove && previous === lastMove.before && lively() ? lastMove : null)
  }, [fen])
  return move?.after === fen ? move : null
}

/** Поле короля под шахом после последнего хода. */
export function kingInCheck(fen: string, lastMove?: Move): string | null {
  if (!lastMove || lastMove.after !== fen || !/[+#]$/.test(lastMove.san)) return null
  const king = lastMove.color === 'w' ? 'bK' : 'wK'
  return SQUARES.find((s) => pieceAt(fen, s) === king) ?? null
}

type Place = (square: string) => CSSProperties
const SHARDS = Array.from({ length: 11 }, (_, i) => {
  const angle = (i / 11) * Math.PI * 2 + (i % 3) * 0.3
  const far = 55 + ((i * 37) % 50)
  return { '--x': `${Math.round(Math.cos(angle) * far)}%`, '--y': `${Math.round(Math.sin(angle) * far - 15)}%`, '--turn': `${(i * 97) % 360}deg`, '--size': `${12 + ((i * 5) % 11)}%` } as CSSProperties
})

/** Взятая фигура рассыпается. При взятии на проходе она стоит не там, куда пришла пешка. */
export function Shatter({ move, place }: { move: Move; place: Place }) {
  const pieces = usePieces()
  const code = (move.color === 'w' ? 'b' : 'w') + move.captured!.toUpperCase()
  return (
    <span className={`shatter is-${code[0]}`} style={place(move.flags.includes('e') ? move.to[0] + move.from[1] : move.to)} aria-hidden="true">
      <span>{pieces[code]()}</span>
      {SHARDS.map((style, i) => <b key={i} style={style}><i /></b>)}
    </span>
  )
}

/** Кольцо вокруг короля под шахом. */
export const Alarm = ({ style }: { style: CSSProperties }) => <i className="alarm" style={style} aria-hidden="true" />

/** Вспышка от блестящего или сильного хода. */
export const Flash = ({ quality, style }: { quality: Quality; style: CSSProperties }) => <span className={`flash is-${quality}`} aria-hidden="true"><i style={style} /></span>
