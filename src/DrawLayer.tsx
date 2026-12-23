import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { COLORS, draw, useDrawing, type Color, type Shape } from './drawing'

/** Стрелка в клетках доски: от центра поля до центра поля. */
export function arrowPath([x1, y1]: number[], [x2, y2]: number[]) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len]
  const p = (along: number, aside: number) => `${x1 + ux * along - uy * aside} ${y1 + uy * along + ux * aside}`
  const [w, head, tip] = [0.09, 0.42, len - 0.08]
  return `M${p(0.3, w)}L${p(tip - head, w)}L${p(tip - head, 0.25)}L${p(tip, 0)}L${p(tip - head, -0.25)}L${p(tip - head, -w)}L${p(0.3, -w)}Z`
}

/** Рисунки поверх доски. Правая кнопка мыши рисует всегда, левая и палец — в режиме карандаша. */
export default function DrawLayer({ id, flipped }: { id: string; flipped: boolean }) {
  const { on, color, shapes } = useDrawing()
  const layer = useRef<SVGSVGElement>(null)
  const [draft, setDraft] = useState<Shape | null>(null)

  const center = (sq: string) => {
    const x = sq.charCodeAt(0) - 97
    const y = 8 - Number(sq[1])
    return flipped ? [7.5 - x, 7.5 - y] : [x + 0.5, y + 0.5]
  }
  function square(e: { clientX: number; clientY: number }): string | null {
    const box = layer.current!.getBoundingClientRect()
    let x = Math.floor(((e.clientX - box.left) / box.width) * 8)
    let y = Math.floor(((e.clientY - box.top) / box.height) * 8)
    if (x < 0 || y < 0 || x > 7 || y > 7) return null
    if (flipped) [x, y] = [7 - x, 7 - y]
    return `${'abcdefgh'[x]}${8 - y}`
  }

  // Начинаем рисунок правой кнопкой на самой доске, пока слой пропускает нажатия.
  useEffect(() => {
    const board = layer.current!.parentElement!
    const down = (e: globalThis.PointerEvent) => {
      if (e.button !== 2) return
      const from = square(e)
      if (!from) return
      e.stopPropagation()
      const paint: Color = e.shiftKey ? 'red' : e.altKey ? 'blue' : e.ctrlKey || e.metaKey ? 'yellow' : color
      setDraft({ from, color: paint })
    }
    const menu = (e: Event) => e.preventDefault()
    board.addEventListener('pointerdown', down, true)
    board.addEventListener('contextmenu', menu)
    return () => {
      board.removeEventListener('pointerdown', down, true)
      board.removeEventListener('contextmenu', menu)
    }
  }, [color, flipped])

  useEffect(() => {
    if (!draft) return
    const move = (e: globalThis.PointerEvent) => {
      const to = square(e)
      setDraft((d) => d && { ...d, to: to && to !== d.from ? to : undefined })
    }
    const up = (e: globalThis.PointerEvent) => {
      const to = square(e)
      // Отпустили за краем доски — рисунок отменяется.
      if (to) draw(id, { from: draft.from, color: draft.color, ...(to !== draft.from && { to }) })
      setDraft(null)
    }
    const cancel = () => setDraft(null)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
    }
  }, [draft?.from, draft?.color, id, flipped])

  function start(e: PointerEvent) {
    if (e.button !== 0) return
    const from = square(e)
    if (from) setDraft({ from, color })
  }

  return (
    <svg ref={layer} className={`draw-layer${on ? ' is-on' : ''}`} viewBox="0 0 8 8" onPointerDown={on ? start : undefined} aria-hidden="true">
      {[...(shapes[id] ?? []), ...(draft ? [draft] : [])].map((s, i) => {
        const [x, y] = center(s.from)
        return s.to ? (
          <path key={i} d={arrowPath([x, y], center(s.to))} fill={COLORS[s.color]} />
        ) : (
          <circle key={i} cx={x} cy={y} r="0.44" fill="none" stroke={COLORS[s.color]} strokeWidth="0.09" />
        )
      })}
    </svg>
  )
}
