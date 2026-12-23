import type { ReactNode } from 'react'
import { usePieces } from './pieces'

/** Тренер и его реплика. */
export default function Coach({ children }: { children: ReactNode }) {
  const pieces = usePieces()
  return (
    <div className="coach">
      <span className="coach-face" aria-hidden="true">{pieces.wN()}</span>
      <div className="coach-says">{children}</div>
    </div>
  )
}
