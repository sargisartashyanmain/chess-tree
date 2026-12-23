import { useEffect, useRef, useState } from 'react'
import Medal from './Medal'
import { achievements, earned, type Achievement } from './achievements'
import { t } from './i18n'
import { useProgress } from './progress'
import { playSound } from './sound'

/** Сообщение о новой награде. */
export default function Unlocked() {
  const p = useProgress()
  const known = useRef<Set<string> | null>(null)
  const [fresh, setFresh] = useState<Achievement | null>(null)
  useEffect(() => {
    const all = earned(achievements(p))
    const news = known.current ? all.filter((a) => !known.current!.has(a.id)) : []
    known.current = new Set(all.map((a) => a.id))
    // Сразу много наград бывает только при переносе прогресса: о них не сообщаем.
    if (!news.length || news.length > 2) return
    setFresh(news.at(-1)!)
    playSound('win')
  }, [p])
  useEffect(() => {
    if (!fresh) return
    const timer = setTimeout(() => setFresh(null), 6000)
    return () => clearTimeout(timer)
  }, [fresh])
  return (
    <div className="unlocked" role="status">
      {fresh && <a href="#/stats" onClick={() => setFresh(null)}><Medal icon={fresh.icon} tier={fresh.tier} got /><span><b>{t('Новое достижение: {name}', { name: fresh.name })}</b>{fresh.text}</span></a>}
    </div>
  )
}
