import { useEffect, useState, type ReactNode } from 'react'
import { useHoliday } from './Festive'
import Mascot, { type Feeling } from './Mascot'
import { longAway, savedGrowth } from './growth'
import { useProgress } from './progress'

function useGrowth() {
  const p = useProgress()
  return { growth: savedGrowth(p), autumn: longAway(p) }
}

/** Росток засыпает, если к сайту долго не прикасаются. */
function useAsleep(seconds = 75) {
  const [asleep, setAsleep] = useState(false)
  useEffect(() => {
    let timer = 0
    const wake = () => {
      setAsleep(false)
      clearTimeout(timer)
      timer = window.setTimeout(() => setAsleep(true), seconds * 1000)
    }
    const events = ['pointerdown', 'pointermove', 'keydown', 'scroll'] as const
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }))
    wake()
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, wake))
    }
  }, [seconds])
  return asleep
}

/** Росток с его нынешним ростом. Если долго ничего не делать, засыпает. */
export default function Rostok({ feeling = 'calm' }: { feeling?: Feeling }) {
  const { growth, autumn } = useGrowth()
  const asleep = useAsleep()
  const holiday = useHoliday()
  return <span className="rostok"><Mascot feeling={asleep && feeling !== 'happy' ? 'sleep' : autumn && feeling === 'calm' ? 'sad' : feeling} growth={growth} autumn={autumn} holiday={holiday} /></span>
}

/** Росток и его реплика. */
export const Buddy = ({ feeling, children }: { feeling?: Feeling; children: ReactNode }) => (
  <div className="coach buddy">
    <Rostok feeling={feeling} />
    <div className="coach-says">{children}</div>
  </div>
)

/** Итог задачи: рядом Росток, который на него отвечает. */
export function Verdict({ tone, feeling, children }: { tone?: 'good' | 'bad' | null; feeling?: Feeling; children: ReactNode }) {
  return (
    <div className="with-rival">
      <Rostok feeling={feeling ?? (tone === 'good' ? 'happy' : tone === 'bad' ? 'sad' : 'calm')} />
      <div className={`verdict${tone ? ` is-${tone}` : ''}`} aria-live="polite">{children}</div>
    </div>
  )
}
