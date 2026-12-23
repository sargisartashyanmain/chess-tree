import { Suspense, lazy, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent as Key } from 'react'
import type { Move } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import Badge from './Badge'
import DrawLayer, { arrowPath } from './DrawLayer'
import { COLORS, boardKey, useDrawing } from './drawing'
import { Alarm, Flash, Shatter, kingInCheck, useForward } from './effects'
import { HEAT, HeatContext, control, paint } from './heat'
import { BOARDS, MATTER, MS, lively, textureOf, useLook } from './look'
import { SETS } from './pieces'
import { moveName, pieceName } from './San'
import type { Quality } from './quality'
import { pieceAt } from './vision'
import { useMoveSound } from './sound'
import { movesFor } from './tree'
import { t } from './i18n'

const Board3D = lazy(() => import('./Board3D'))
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
  arrows?: (Pick<Move, 'from' | 'to'> & { reply?: boolean })[]
  /** Значок на поле, куда пришла фигура. */
  mark?: { square: string; quality: Quality }
  /** Качество возможных ходов: показываем для выбранной фигуры. */
  qualityOf?: (move: Move) => Quality | undefined
  /** Без букв и цифр: в упражнении на координаты они были бы подсказкой. */
  bare?: boolean
  /** Вместо ходов — просто выбор поля. */
  onPick?: (square: string) => void
  /** Стрелки планов: лежат под рисунками человека. */
  plans?: { path: string[]; mine: boolean }[]
  /** Подкрасить поля. */
  tint?: Record<string, string>
}

/** Что стоит на поле, для экранного диктора. */
function squareName(fen: string, square: string, bare?: boolean) {
  const piece = pieceAt(fen, square)
  const name = piece ? `${piece[0] === 'w' ? t('белые') : t('чёрные')}, ${pieceName(piece[1])}` : t('пусто')
  return bare ? t('поле') : `${square}, ${name}`
}

const wide = window.matchMedia('(min-width: 901px)')
const useWide = () => useSyncExternalStore((l) => {
  wide.addEventListener('change', l)
  return () => wide.removeEventListener('change', l)
}, () => wide.matches)

export default function Board({ fen, lastMove, flipped, active = true, selected, onSelect, onMove, arrows = [], mark, qualityOf, bare, onPick, tint, plans }: Props) {
  const look = useLook()
  const pieces = SETS[look.pieces]
  const [light, dark, onLight, onDark] = BOARDS[look.board].colors
  const letters = { fontSize: look.coords === 'large' ? 18 : 12, fontWeight: look.coords === 'large' ? 700 : 600 }
  const [promotion, setPromotion] = useState<Move[] | null>(null)
  const placed = useMoveSound(fen, lastMove)
  const legal = active ? movesFor(fen) : []
  /** На широком экране буквы и цифры стоят на рамке, на телефоне — в полях: место там дороже. */
  const framed = useWide() && look.coords !== 'off' && !bare
  const forward = useForward(fen, lastMove)
  const attacked = kingInCheck(fen, lastMove)
  const mated = attacked !== null && lastMove!.san.endsWith('#')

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

  function press(square: string) {
    if (onPick) return onPick(square)
    if (selected && tryMove(selected, square).found) return
    onSelect(square !== selected && legal.some((m) => m.from === square) ? square : null)
  }

  // Клавиатура: рамка ходит стрелками, Enter берёт и ставит фигуру. Включается, только если на доску пришли клавишей Tab.
  const [cursor, setCursor] = useState<string | null>(null)
  function onKeyDown(e: Key<HTMLDivElement>) {
    if (!cursor || promotion || e.altKey || e.ctrlKey || e.metaKey) return
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
    if (step) {
      const k = flipped ? -1 : 1
      const x = Math.min(7, Math.max(0, cursor.charCodeAt(0) - 97 + step[0] * k))
      const y = Math.min(8, Math.max(1, Number(cursor[1]) + step[1] * k))
      setCursor(`${'abcdefgh'[x]}${y}`)
    } else if (e.key === 'Enter' || e.key === ' ') press(cursor)
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  // Библиотека делает каждую фигуру отдельной остановкой Tab. Доска — одна остановка.
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const quiet = () => box.current!.querySelectorAll('[aria-roledescription="draggable"]').forEach((el) => {
      for (const name of ['role', 'tabindex', 'aria-roledescription', 'aria-describedby', 'aria-disabled']) el.removeAttribute(name)
    })
    quiet()
    // После анимации библиотека создаёт фигуры заново, уже без участия этого компонента.
    const watch = new MutationObserver(quiet)
    watch.observe(box.current!, { childList: true, subtree: true })
    return () => watch.disconnect()
  }, [])

  const warm = useContext(HeatContext)
  const held = useMemo(() => (warm ? control(fen) : null), [warm, fen])

  const squareStyles: Record<string, CSSProperties> = {}
  if (lastMove) {
    squareStyles[lastMove.from] = { backgroundColor: MARK }
    squareStyles[lastMove.to] = { backgroundColor: MARK }
  }
  if (attacked) squareStyles[attacked] = { ...squareStyles[attacked], backgroundImage: 'radial-gradient(circle, rgb(225 40 40 / 0.95) 20%, rgb(225 40 40 / 0.55) 55%, transparent 78%)' }
  if (selected) {
    squareStyles[selected] = { backgroundColor: MARK }
    for (const m of legal.filter((m) => m.from === selected))
      squareStyles[m.to] = { ...squareStyles[m.to], backgroundImage: m.captured ? RING : DOT }
  }

  for (const [square, color] of Object.entries(tint ?? {})) squareStyles[square] = { ...squareStyles[square], backgroundColor: color }

  // Краска ложится поверх дерева, но под фигуру, точки ходов и шах.
  for (const [square, pair] of Object.entries(held ?? {})) {
    const color = paint(pair)
    if (!color) continue
    const over = squareStyles[square]?.backgroundImage
    squareStyles[square] = { ...squareStyles[square], backgroundImage: `${over ? `${over}, ` : ''}linear-gradient(${color}, ${color})` }
  }

  // Объёмная доска. Пока рисуют карандашом или выбирают поля, доска плоская: по ней точнее попадать.
  const { on: pencil, shapes } = useDrawing()
  const [broken, setBroken] = useState(false)
  const [project, setProject] = useState<{ of: (square: string) => { left: string; top: string } } | null>(null)
  const solid = look.view === 'solid' && !bare && !onPick && !pencil && !broken

  const middle = (square: string) => {
    const [x, y] = [square.charCodeAt(0) - 97, 8 - Number(square[1])]
    return flipped ? [7.5 - x, 7.5 - y] : [x + 0.5, y + 0.5]
  }
  const place = (square: string) => {
    if (solid && project) return project.of(square)
    const [x, y] = [square.charCodeAt(0) - 97, 8 - Number(square[1])]
    return { left: `${(flipped ? 7 - x : x) * 12.5}%`, top: `${(flipped ? 7 - y : y) * 12.5}%` }
  }
  const marks = new Map<string, Quality>()
  if (mark && !selected) marks.set(mark.square, mark.quality)
  if (selected)
    for (const m of legal.filter((m) => m.from === selected)) {
      const quality = qualityOf?.(m)
      if (quality) marks.set(m.to, quality)
    }

  const solidTints: Record<string, { color: string; alpha: number }> = {}
  if (solid) {
    for (const [square, [w, b]] of Object.entries(held ?? {})) if (w || b) solidTints[square] = { color: `rgb(${HEAT[w === b ? 'even' : w > b ? 'w' : 'b'].replaceAll(' ', ',')})`, alpha: [0.5, 0.5, 0.66, 0.82][Math.min(3, Math.abs(w - b))] }
    for (const square of [lastMove?.from, lastMove?.to, selected]) if (square) solidTints[square] = { color: '#d6cd4a', alpha: 0.72 }
    if (attacked) solidTints[attacked] = { color: '#e02828', alpha: 0.8 }
    for (const [square, color] of Object.entries(tint ?? {})) solidTints[square] = { color: color.replace(/rgb\((\d+) (\d+) (\d+).*/, 'rgb($1,$2,$3)'), alpha: 0.72 }
  }

  const files = flipped ? 'hgfedcba' : 'abcdefgh'
  return (
    <div className={`board-frame${framed && !solid ? ' has-coords' : ''}${solid ? ' is-solid' : ''}`}>
    {framed && !solid && (
      <div className={`frame-coords${look.coords === 'large' ? ' is-large' : ''}`} aria-hidden="true">
        <span className="frame-files">{[...files].map((x) => <i key={x}>{x}</i>)}</span>
        <span className="frame-ranks">{[...files].map((_, i) => <i key={i}>{flipped ? i + 1 : 8 - i}</i>)}</span>
      </div>
    )}
    <div
      ref={box}
      className="board"
      role="application"
      aria-label={t('Доска. Стрелки двигают рамку, Enter выбирает поле.')}
      tabIndex={0}
      onFocus={(e) => e.target === e.currentTarget && e.currentTarget.matches(':focus-visible') && setCursor(cursor ?? (flipped ? 'e7' : 'e2'))}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setCursor(null)}
      onPointerDown={() => setCursor(null)}
      onKeyDown={onKeyDown}
    >
      <p className="sr-only" aria-live="polite">{lastMove && moveName(lastMove)}</p>
      <p className="sr-only" aria-live="assertive">{cursor && `${squareName(fen, cursor, bare)}${cursor === selected ? `, ${t('выбрано')}` : selected && legal.some((m) => m.from === selected && m.to === cursor) ? `, ${t('можно пойти')}` : ''}`}</p>
      {solid ? (
        <Suspense fallback={<div className="board3d" />}>
          <Board3D
            fen={fen} lastMove={lastMove} flipped={!!flipped} selected={selected} mated={mated ? attacked : null} tints={solidTints}
            dots={Object.fromEntries(legal.filter((m) => m.from === selected).map((m) => [m.to, Boolean(m.captured)]))}
            arrows={[
              ...(plans ?? []).flatMap(({ path, mine }) => path.slice(1).map((to, i) => ({ from: path[i], to, color: mine ? '#2b8fbd' : '#c9402f' }))),
              ...(shapes[boardKey(fen)] ?? []).flatMap((s) => (s.to ? [{ from: s.from, to: s.to, color: COLORS[s.color] }] : [])),
              ...arrows.map((m, i) => ({ from: m.from, to: m.to, color: i || m.reply ? '#a8432f' : '#1f6b4c' })),
            ]}
            colors={{ light, dark, onDark, texture: textureOf(look.board), white: MATTER[look.pieces][0], black: MATTER[look.pieces][1] }}
            coords={look.coords !== 'off'} ms={lively() ? MS[look.speed] * 1.6 : 0}
            movable={(s) => legal.some((m) => m.from === s)} onPress={press} onPlace={(of) => setProject({ of })} onFail={() => setBroken(true)}
          />
        </Suspense>
      ) : <Chessboard
        options={{
          id: 'board',
          position: fen,
          boardOrientation: flipped ? 'black' : 'white',
          squareStyles,
          arrows: arrows.map((m, i) => ({ startSquare: m.from, endSquare: m.to, color: i || m.reply ? '#a8432f' : '#1f6b4c' })),
          allowDrawingArrows: false,
          pieces,
          animationDurationInMs: MS[look.speed],
          showAnimations: look.speed !== 'off',
          showNotation: look.coords !== 'off' && !bare && !framed,
          draggingPieceStyle: { transform: 'scale(1.18) translateY(-6%)', filter: 'drop-shadow(0 10px 8px rgb(0 0 0 / 0.4))' },
          lightSquareStyle: { backgroundColor: light, backgroundImage: 'var(--tex-light)' },
          darkSquareStyle: { backgroundColor: dark, backgroundImage: 'var(--tex-dark)' },
          lightSquareNotationStyle: { color: onLight, ...letters },
          darkSquareNotationStyle: { color: onDark, ...letters },
          dropSquareStyle: { boxShadow: 'inset 0 0 0 4px #d6cd4a' },
          canDragPiece: ({ square }) => legal.some((m) => m.from === square),
          onPieceDrag: ({ square }) => onSelect(square),
          onPieceDrop: ({ sourceSquare, targetSquare }) => {
            const { accepted } = targetSquare !== null && targetSquare !== sourceSquare ? tryMove(sourceSquare, targetSquare) : { accepted: false }
            if (accepted) placed()
            return accepted
          },
          onSquareClick: ({ square }) => {
            press(square)
          },
        }}
      />}
      {[...marks].map(([square, quality]) => {
        return <span key={square} className="board-mark" style={place(square)}><Badge quality={quality} /></span>
      })}
      {!solid && (selected || mated) && <style>{`${selected ? `.board #board-square-${selected} svg{transform:scale(1.1) translateY(-4%)}` : ''}${mated ? `.board #board-square-${attacked} [data-piece] svg{transform:rotate(${files.indexOf(attacked![0]) > 5 ? -82 : 82}deg);animation:king-falls 700ms 250ms cubic-bezier(.5,0,.7,1) backwards}` : ''}`}</style>}
      {!solid && forward?.captured && <Shatter key={fen} move={forward} place={place} />}
      {!solid && attacked && <Alarm key={`k${fen}`} style={place(attacked)} />}
      {!solid && mark && !selected && (mark.quality === 'brilliant' || mark.quality === 'great') && <Flash key={`f${fen}`} quality={mark.quality} style={place(mark.square)} />}
      {cursor && <i className="board-cursor" style={place(cursor)} />}
      {held && !solid && Object.entries(held).map(([square, [w, b]]) => (w || b) > 0 && <b key={square} className="heat-mark" style={place(square)} aria-hidden="true">{w === b ? '=' : Math.abs(w - b)}</b>)}
      {!solid && plans && plans.length > 0 && (
        <svg className="plan-layer" viewBox="0 0 8 8" aria-hidden="true">
          {plans.map(({ path, mine }) => path.slice(1).map((to, i) => <path key={`${path[i]}${to}${mine}`} className={mine ? 'is-mine' : undefined} d={arrowPath(middle(path[i]), middle(to))} />))}
        </svg>
      )}
      {!solid && <DrawLayer id={boardKey(fen)} flipped={!!flipped} />}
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
                {pieces[m.color + m.promotion!.toUpperCase()]()}
              </button>
            ))}
          </div>
          <button className="btn" onClick={close}>{t('Отмена')}</button>
        </div>
      )}
    </div>
    </div>
  )
}
