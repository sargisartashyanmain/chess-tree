import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { DEFAULT_POSITION } from 'chess.js'
import { CHARACTERS } from './characters'
import { week } from './collection'
import { Icon } from './Icon'
import { lang, t } from './i18n'
import Portrait, { FACES } from './Portrait'
import { useProgress } from './progress'
import Rostok from './Rostok'
import ShareCard from './ShareCard'
import { dayKey, fromDay } from './schedule'
import { nb } from './text'

interface Slide { hue: number; big: string; title: string; text: string; art: ReactNode }

/** История недели: несколько крупных карточек, которые листают нажатием. */
export default function Story({ onClose }: { onClose: () => void }) {
  const p = useProgress()
  const dialog = useRef<HTMLDialogElement>(null)
  const [at, setAt] = useState(0)
  const [card, setCard] = useState(false)
  const w = week(p, dayKey())
  useEffect(() => { if (!dialog.current!.open) dialog.current!.showModal() }, [])

  const leaves = (
    <ol className="story-days">
      {w.days.map((d) => <li key={d.day} className={`day is-${d.effort}`}><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 38C4 30 4 12 20 2C36 12 36 30 20 38z" /></svg>{fromDay(d.day).toLocaleDateString(lang, { weekday: 'short' })}<span className="sr-only">{d.effort ? t('занимались') : t('без занятий')}</span></li>)}
    </ol>
  )
  const theory = w.lessons + w.endgames + w.reviews
  const slides: Slide[] = w.active === 0
    ? [{ hue: 210, big: '0', title: t('Неделя отдыха'), text: t('За семь дней занятий не было. Решите одну задачу, и история начнётся.'), art: <Rostok feeling="sad" /> }]
    : [
        { hue: 150, big: t('{done} из {total}', { done: w.active, total: 7 }), title: t('Дни с занятиями'), text: w.active >= 5 ? t('Отличный ритм! Так и появляется привычка.') : t('Лучше понемногу каждый день, чем много раз в неделю.'), art: leaves },
        ...(w.puzzles ? [{ hue: 24, big: String(w.puzzles), title: t('Задачи'), text: t('Столько раз вы искали лучший ход.'), art: <Icon name="puzzles" /> }] : []),
        ...(w.rating !== null ? [{ hue: w.rating >= 0 ? 90 : 350, big: `${w.rating > 0 ? '+' : w.rating < 0 ? '−' : ''}${Math.abs(w.rating)}`, title: t('Рейтинг'), text: w.rating > 0 ? t('Вы стали сильнее, чем неделю назад.') : w.rating < 0 ? t('Бывает. Значит, задачи попались на вырост.') : t('Рейтинг на месте: сила держится.'), art: <Icon name="cup" /> }] : []),
        ...(theory ? [{ hue: 280, big: String(theory), title: t('Теория и повторение'), text: t('Новые варианты, окончания и то, что вы вспомнили.'), art: <Icon name="gambits" /> }] : []),
        ...(w.games ? [{ hue: 200, big: t('{done} из {total}', { done: w.wins, total: w.games }), title: t('Победы в партиях'), text: w.topWin ? t('Самый сильный побеждённый: {name}.', { name: CHARACTERS[w.topWin - 1].name }) : t('Победа ещё впереди. Разберите одну из партий.'), art: w.topWin ? <span className="story-face"><Portrait who={FACES[w.topWin - 1]} mood="sad" /></span> : <Icon name="play" /> }] : []),
        { hue: 45, big: t('До встречи!'), title: t('Росток говорит спасибо'), text: t('Новая неделя уже началась. Продолжим?'), art: <Rostok feeling="happy" /> },
      ]
  const slide = slides[at]
  const last = at === slides.length - 1
  const go = (n: number) => setAt(Math.max(0, Math.min(slides.length - 1, n)))

  if (card) return (
    <ShareCard onClose={onClose} card={{
      title: p.name || t('Мои шахматы'), big: t('Моя неделя'), note: t('Дней с занятиями: {n}', { n: w.active }), fen: DEFAULT_POSITION, side: 'w',
      facts: [[t('Задачи'), w.puzzles], [t('Теория и повторение'), theory], [t('Победы в партиях'), w.wins], [t('Рейтинг'), p.rating]],
    }} />
  )
  return (
    <dialog ref={dialog} className="story" aria-label={t('Моя неделя')} onClose={onClose} style={{ '--hue': slide.hue } as CSSProperties}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(at + 1); if (e.key === 'ArrowLeft') go(at - 1) }}>
      <div className="story-bars" aria-hidden="true">{slides.map((_, i) => <i key={i} className={i <= at ? 'is-on' : undefined} />)}</div>
      <button className="btn-close" aria-label={t('Закрыть')} onClick={() => dialog.current!.close()}><Icon name="close" /></button>
      <div className="story-slide" key={at} aria-live="polite">
        <div className="story-art">{slide.art}</div>
        <h2>{slide.title}</h2>
        <strong>{slide.big}</strong>
        <p>{nb(slide.text)}</p>
      </div>
      <div className="story-nav">
        {at > 0 && <button className="btn" onClick={() => go(at - 1)}>{t('Назад')}</button>}
        {!last ? <button className="btn btn-main" autoFocus onClick={() => go(at + 1)}>{t('Дальше')}</button>
          : w.active ? <button className="btn btn-main" onClick={() => setCard(true)}>{t('Карточка для друзей')}</button>
          : <a className="btn btn-main" href="#/puzzles">{t('Решать задачи')}</a>}
      </div>
    </dialog>
  )
}
