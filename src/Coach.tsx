import type { ReactNode } from 'react'
import Portrait, { type Mood } from './Portrait'

/** Тренер и его реплика. */
export default function Coach({ mood, children }: { mood?: Mood; children: ReactNode }) {
  return (
    <div className="coach">
      <span className="coach-face"><Portrait who="coach" mood={mood} /></span>
      <div className="coach-says">{children}</div>
    </div>
  )
}
