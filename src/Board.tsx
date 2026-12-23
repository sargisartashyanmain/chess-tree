import { useEffect, useState, type CSSProperties } from 'react'
import type { Move } from 'chess.js'
import { Chessboard, defaultPieces } from 'react-chessboard'
import Badge from './Badge'
import DrawLayer from './DrawLayer'
import { boardKey } from './drawing'
import { pieceName } from './San'
import type { Quality } from './quality'
import { useMoveSound } from './sound'
import { movesFor } from './tree'
import { t } from './i18n'

const MARK = 'rgba(214, 205, 74, 0.72)'
const DOT = 'radial-gradient(circle, #23382c 17%, transparent 19%)'
const RING = 'radial-gradient(circle, transparent 60%, #23382c 62%, #23382c 68%, transparent 70%)'

interface Props {
  fen: string
  lastMove?: Move
  flipped?: boolean
  /** Можно ли сейчас ходить. */
  active?: boolean
  selected: string | null
  onSelect: (square: string | null) => void
  /** Возвращает false, если ход не принят и фигура должна вернуться. */
  onMove: (move: Move) => boolean | void
  /** Вторая стрелка — ответ соперника, она другого цвета. */
  arrows?: Pick<Move, 'from' | 'to'>[]
  /** Значок на поле, куда пришла фигура. */
  mark?: { square: string; quality: Quality }
  /** Качество возможных ходов: показываем для выбранной фигуры. */
  qualityOf?: (move: Move) => Quality | undefined
}

export default function Board({ fen, lastMove, flipped, active = true, selected, onSelect, onMove, arrows = [], mark, qualityOf }: Props) {
  const [promotion, setPromotion] = useState<Move[] | null>(null)
  const placed = useMoveSound(fen, lastMove)
  const legal = active ? movesFor(fen) : []

  function close() {
    onSelect(null)
    setPromotion(null)
  }

  useEffect(close, [fen])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function tryMove(from: string, to: string) {
    const options = legal.filter((m) => m.from === from && m.to === to)
    if (options.length > 1) setPromotion([...options].reverse())
    else if (options.length === 1) {
      close()
      return { found: true, accepted: onMove(options[0]) !== false }
    }
    return { found: options.length > 0, accepted: false }
  }

  const squareStyles: Record<string, CSSProperties> = {}
  if (lastMove) {
    squareStyles[lastMove.from] = { backgroundColor: MARK }
    squareStyles[lastMove.to] = { backgroundColor: MARK }
  }
  if (selected) {
    squareStyles[selected] = { backgroundColor: MARK }
    for (const m of legal.filter((m) => m.from === selected))
      squareStyles[m.to] = { ...squareStyles[m.to], backgroundImage: m.captured ? RING : DOT }
  }

  const marks = new Map<string, Quality>()
  if (mark && !selected) marks.set(mark.square, mark.quality)
  if (selected)
    for (const m of legal.filter((m) => m.from === selected)) {
      const quality = qualityOf?.(m)
      if (quality) marks.set(m.to, quality)
    }

  return (
    <div className="board">
      <Chessboard
        options={{
          id: 'board',
          position: fen,
          boardOrientation: flipped ? 'black' : 'white',
          squareStyles,
          arrows: arrows.map((m, i) => ({ startSquare: m.from, endSquare: m.to, color: i ? '#a8432f' : '#1f6b4c' })),
          allowDrawingArrows: false,
          animationDurationInMs: 220,
          lightSquareStyle: { backgroundColor: '#ecd9b4' },
          darkSquareStyle: { backgroundColor: '#ad7448' },
          lightSquareNotationStyle: { color: '#7a4a28', fontSize: 12, fontWeight: 600 },
          darkSquareNotationStyle: { color: '#fdf3df', fontSize: 12, fontWeight: 600 },
          dropSquareStyle: { boxShadow: 'inset 0 0 0 4px #d6cd4a' },
          canDragPiece: ({ square }) => legal.some((m) => m.from === square),
          onPieceDrag: ({ square }) => onSelect(square),
          onPieceDrop: ({ sourceSquare, targetSquare }) => {
            const { accepted } = targetSquare !== null && targetSquare !== sourceSquare ? tryMove(sourceSquare, targetSquare) : { accepted: false }
            if (accepted) placed()
            return accepted
          },
          onSquareClick: ({ square }) => {
            if (selected && tryMove(selected, square).found) return
            onSelect(square !== selected && legal.some((m) => m.from === square) ? square : null)
          },
        }}
      />
      {[...marks].map(([square, quality]) => {
        const [x, y] = [square.charCodeAt(0) - 97, 8 - Number(square[1])]
        return <span key={square} className="board-mark" style={{ left: `${(flipped ? 7 - x : x) * 12.5}%`, top: `${(flipped ? 7 - y : y) * 12.5}%` }}><Badge quality={quality} /></span>
      })}
      <DrawLayer id={boardKey(fen)} flipped={!!flipped} />
      {promotion && (
        <div className="promotion" role="dialog" aria-label={t('Превращение пешки')}>
          <p>{t('В кого превратить пешку?')}</p>
          <div>
            {promotion.map((m) => (
              <button
                key={m.lan}
                autoFocus={m.promotion === 'q'}
                aria-label={pieceName(m.promotion!)}
                onClick={() => {
                  close()
                  onMove(m)
                }}
              >
                {defaultPieces[m.color + m.promotion!.toUpperCase()]()}
              </button>
            ))}
          </div>
          <button className="btn" onClick={close}>{t('Отмена')}</button>
        </div>
      )}
    </div>
  )
}
