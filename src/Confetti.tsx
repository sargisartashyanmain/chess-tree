import type { CSSProperties } from 'react'
import { usePieces } from './pieces'

const KINDS = ['wP', 'bN', 'wQ', 'bP', 'wB', 'bR', 'wN', 'bQ', 'wR', 'bB']
/** Маленькие фигуры сыплются сверху. Раскладка постоянная, поэтому перерисовка её не сбивает. */
export default function Confetti() {
  const pieces = usePieces()
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37 + 5) % 100}%`, '--size': `${20 + ((i * 7) % 18)}px`, '--sway': `${((i * 53) % 90) - 45}px`, '--turn': `${((i * 71) % 720) - 360}deg`, animationDelay: `${(i * 83) % 900}ms`, animationDuration: `${1900 + ((i * 131) % 1300)}ms` } as CSSProperties}>
          {i % 3 ? pieces[KINDS[i % KINDS.length]]() : <b style={{ background: ['#f2c063', '#d8354a', '#63a7a0', '#7d5fa8'][i % 4] }} />}
        </i>
      ))}
    </div>
  )
}
