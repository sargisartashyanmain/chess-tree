import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Icon } from '../Icon'
import { STAGES, stageFor, topics, type Step, type Topic } from '../data/roadmap'
import { t } from '../i18n'
import { LESSONS, studied } from '../lessons'
import { lively } from '../look'
import { setMark, useProgress, type Mark, type Progress } from '../progress'
import { href } from '../router'
import { usePieces } from '../pieces'
import { nb } from '../text'

/** Отметка вручную важнее автоматической. */
export function topicState(p: Progress, topic: Topic): Mark | null {
  if (p.marks[topic.id]) return p.marks[topic.id]
  const list = topic.lessons ?? []
  if (!list.length) return null
  if (list.every((id) => studied(p, id) === LESSONS[id].keys.length)) return 'done'
  return list.some((id) => studied(p, id) > 0) ? 'learning' : null
}

/** Дорога петляет: главные темы стоят то левее, то правее середины. */
const BEND = 74
const road = (x: number) => `M0 0C0 26 ${x} 18 ${x} 50S0 74 0 100`

const H = 52
const LINK = 56

/** Кривые от средней темы к подтемам. */
function Links({ n, rows, side }: { n: number; rows: number; side: 'left' | 'right' }) {
  const height = rows * H
  const top = ((rows - n) * H) / 2
  return (
    <svg className="road-links" width={LINK} height={height} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const y = top + (i + 0.5) * H
        const [a, b] = side === 'left' ? [LINK, 0] : [0, LINK]
        return <path key={i} d={`M${a} ${height / 2}C${LINK / 2} ${height / 2} ${LINK / 2} ${y} ${b} ${y}`} />
      })}
    </svg>
  )
}

export default function Roadmap() {
  const p = useProgress()
  const [open, setOpen] = useState<Topic | null>(null)
  const here = stageFor(p.rating)
  const done = (list: Topic[]) => list.filter((x) => ['done', 'skip'].includes(topicState(p, x) ?? '')).length
  const all = STAGES.flatMap(topics)
  const known = p.rated > 0 || p.test
  const pieces = usePieces()
  const main = STAGES.flatMap((s) => s.steps)
  const passed = (x: Topic) => ['done', 'skip'].includes(topicState(p, x) ?? '')
  // Фигура ждёт на первой непройденной теме, начиная с этапа по рейтингу.
  const rest = known ? main.slice(main.indexOf(here.steps[0])) : main
  const spot = rest.find((x) => !passed(x)) ?? main.find((x) => !passed(x))
  const standing = STAGES.find((s) => spot && s.steps.includes(spot))

  const box = (x: Topic, main = false) => {
    const state = topicState(p, x)
    const words = { done: t('готово'), learning: t('изучаю'), skip: t('пропущено') }
    return (
      <button key={x.id} className={`topic${main ? ' is-main' : ''}${x.extra ? ' is-extra' : ''}${state ? ` is-${state}` : ''}`} onClick={() => setOpen(x)}>
        <span>{t(x.name)}</span>
        {state && <span className="sr-only">, {words[state]}</span>}
      </button>
    )
  }
  const row = (s: Step) => {
    const rows = Math.max(1, s.left.length, s.right.length)
    const bend = main.indexOf(s) % 2 ? BEND : -BEND
    return (
      <li key={s.id} className={`road-row${passed(s) ? ' is-passed' : ''}`} style={{ '--bend': `${bend}px` } as CSSProperties}>
        <svg className="road-way" viewBox="-120 0 240 100" preserveAspectRatio="none" aria-hidden="true"><path d={road(bend)} /><path d={road(bend)} /></svg>
        <div className="road-side">{s.left.map((x) => box(x))}</div>
        <Links n={s.left.length} rows={rows} side="left" />
        <div className="road-main" id={s === spot ? 'road-here' : undefined}>{s === spot && <span className="road-figure" aria-hidden="true">{pieces[`w${standing!.piece}`]()}</span>}{box(s, true)}</div>
        <Links n={s.right.length} rows={rows} side="right" />
        <div className="road-side">{s.right.map((x) => box(x))}</div>
      </li>
    )
  }

  return (
    <main className="page roadmap">
      <header className="road-head">
        <div>
          <h1>{t('Путь шахматиста')}</h1>
          <p className="lead">{nb(t('Идите сверху вниз. Посередине главные темы, по бокам — что в них входит. Нажмите на тему, чтобы увидеть уроки и отметить её.'))}</p>
        </div>
        <p className="road-total"><b>{done(all)}</b> {t('из {n} тем', { n: all.length })}<progress value={done(all)} max={all.length} aria-hidden="true" />
          {spot && <button className="btn" onClick={() => document.getElementById('road-here')?.scrollIntoView({ block: 'center', behavior: lively() ? 'smooth' : 'auto' })}>{t('К моему месту')}</button>}
        </p>
      </header>
      {!known && (
        <p className="road-test"><span>{nb(t('Не знаете, с чего начать? Тест покажет ваш этап.'))}</span><a className="btn btn-main" href="#/test">{t('Узнать свой рейтинг')}</a></p>
      )}
      <ul className="legend">
        <li><i className="topic is-done" />{t('готово')}</li>
        <li><i className="topic is-learning" />{t('изучаю')}</li>
        <li><i className="topic" />{t('впереди')}</li>
        <li><i className="topic is-extra" />{t('по желанию')}</li>
      </ul>
      {STAGES.map((s) => (
        <section key={s.id} className={`stage-block${s.steps.every(passed) ? ' is-passed' : ''}`}>
          <header>
            <span className="station" aria-hidden="true">{pieces[`w${s.piece}`]()}</span>
            <h2>{t(s.name)}</h2>
            <p>{t('Рейтинг {range}', { range: s.range })}, {t('готово {done} из {total}', { done: done(topics(s)), total: topics(s).length })}</p>
            {known && s === here && <strong>{t('Вы здесь: {rating}', { rating: p.rating })}</strong>}
            <p className="muted">{nb(t(s.text))}</p>
          </header>
          <ol>{s.steps.map(row)}</ol>
        </section>
      ))}
      <p className={`road-end${main.every(passed) ? ' is-passed' : ''}`}>
        <span className="station" aria-hidden="true">{pieces.wK()}</span>
        <b>{t('Король на своём месте')}</b>
        <span>{nb(t('Все главные темы пройдены. Дальше растут на своих партиях.'))}</span>
      </p>
      {open && <Details topic={open} state={topicState(p, open)} progress={p} onClose={() => setOpen(null)} />}
    </main>
  )
}

function Details({ topic, state, progress, onClose }: { topic: Topic; state: Mark | null; progress: Progress; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  const marks: [Mark, string][] = [['learning', t('Изучаю')], ['done', t('Готово')], ['skip', t('Пропустить')]]
  return (
    <dialog className="drawer" ref={dialog} onClose={onClose} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()} aria-labelledby="topic-title">
      <div>
        <button className="drawer-close" aria-label={t('Закрыть')} onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        <h2 id="topic-title">{t(topic.name)}</h2>
        <p>{nb(t(topic.text))}</p>
        <h3>{t('Что запомнить')}</h3>
        <ul className="drawer-points">{topic.points.map((x) => <li key={x}>{nb(t(x))}</li>)}</ul>
        {topic.lessons && (
          <>
            <h3>{t('Уроки и тренировка')}</h3>
            <ul className="drawer-lessons">
              {topic.lessons.map((id) => {
                const l = LESSONS[id]
                return (
                  <li key={id}>
                    <span><b>{l.name}</b> <small>{t('изучено {done} из {total}', { done: studied(progress, id), total: l.keys.length })}</small></span>
                    <a className="btn btn-main" href={href(l.section, id)}>{t('Изучить')}</a>
                    <a className="btn" href={href(l.section, id, 'practice')}>{l.tasks ? t('Задачи') : t('Разыграть')}</a>
                  </li>
                )
              })}
            </ul>
          </>
        )}
        <h3>{t('Отметка')}</h3>
        <div className="drawer-marks">
          {marks.map(([m, name]) => <button key={m} className="btn" aria-pressed={state === m} onClick={() => setMark(topic.id, progress.marks[topic.id] === m ? null : m)}>{name}</button>)}
        </div>
        {topic.lessons && !progress.marks[topic.id] && <p className="muted">{nb(t('Тема отметится сама, когда вы пройдёте урок до конца.'))}</p>}
      </div>
    </dialog>
  )
}
