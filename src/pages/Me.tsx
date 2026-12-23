import { Suspense, lazy, useEffect, useState, type CSSProperties } from 'react'
import AccountPanel from '../AccountPanel'
import { Backdrop } from '../Backdrop'
import { CHARACTERS } from '../characters'
import type { Classic } from '../classics'
import { effort, garden, monthGrid, shiftMonth, stickers, type Plant as Growing, type Sticker } from '../collection'
import { STAGES, stageFor } from '../data/roadmap'
import { Icon } from '../Icon'
import { lang, t } from '../i18n'
import { Sign } from '../Mood'
import { measure } from '../path'
import { usePieces } from '../pieces'
import Plant from '../Plant'
import Portrait, { FACES } from '../Portrait'
import { setName, useProgress, type Progress } from '../progress'
import Rostok from '../Rostok'
import { dayKey, fromDay } from '../schedule'
import { phaseOf, seasonOf } from '../seasons'
import Sky from '../Sky'
import { TEMPERS } from '../temper'
import { nb } from '../text'

const Story = lazy(() => import('../Story'))

/** Профиль: имя, сад из уроков, альбом наклеек и календарь занятий. */
export default function Me({ route }: { route: string[] }) {
  const p = useProgress()
  const all = garden(p)
  const album = stickers(p)
  const got = album.filter((s) => s.got).length
  const plants = [...all.trees, ...all.flowers, ...all.bushes]
  const blooming = plants.filter((x) => x.ripe === 3).length
  const planted = plants.filter((x) => x.ripe > 0).length
  useEffect(() => void measure(p), [p])

  return (
    <main className="page me">
      <h1>{t('Профиль')}</h1>
      <AccountPanel />
      <h2>{t('Мой сад')}</h2>
      <section className="garden">
        <div className="garden-sky">
          <Sky phase={phaseOf()} season={seasonOf()} />
          <Rostok feeling={planted ? 'happy' : 'calm'} />
        </div>
        <div className="garden-who">
          <label><span>{t('Ваше имя')}</span><input value={p.name} maxLength={24} autoComplete="off" placeholder={t('Садовник')} onChange={(e) => setName(e.target.value)} /></label>
          <p><b>{t(stageFor(p.rating).name)}</b><span>{t('Рейтинг')} {p.rating}</span></p>
          <p><b>{t('{done} из {total}', { done: blooming, total: plants.length })}</b><span>{t('растений цветёт')}</span></p>
          <p><b>{t('{done} из {total}', { done: got, total: album.length })}</b><span>{t('наклеек в альбоме')}</span></p>
          <a className="btn" href="#/me/story"><Icon name="story" />{t('Моя неделя')}</a>
        </div>
        <p className="garden-help">{nb(planted ? t('Каждый урок — растение. Изучайте варианты, и оно зацветёт.') : t('Пока здесь только семена. Изучите первый вариант любого урока, и он прорастёт.'))}</p>
        <Bed name={t('Роща дебютов')} kind="tree" list={all.trees} />
        <Bed name={t('Клумба приёмов')} kind="flower" list={all.flowers} />
        <Bed name={t('Грядка окончаний')} kind="bush" list={all.bushes} />
      </section>

      <Album list={album} />
      <Calendar p={p} />
      <p className="meta footer"><a href="#/stats">{t('Рейтинг, темы и достижения')}</a><a href="#/classics">{t('Великие партии')}</a><a href="#/privacy">{t('Какие данные хранит сайт')}</a></p>
      {route[1] === 'story' && <Suspense fallback={null}><Story onClose={() => { if (location.hash === '#/me/story') location.hash = '#/me' }} /></Suspense>}
    </main>
  )
}

function Bed({ name, kind, list }: { name: string; kind: 'tree' | 'flower' | 'bush'; list: Growing[] }) {
  return (
    <section className="bed">
      <h3>{name}</h3>
      <ul>
        {list.map((x, i) => (
          <li key={x.id}>
            <a href={x.href}>
              <Plant kind={kind} ripe={x.ripe} seed={i} hue={TEMPERS[x.id]?.hue ?? (i * 67 + 340) % 360} />
              <b>{nb(x.name)}</b>
              <small>{t('{done} из {total}', { done: x.done, total: x.total })}</small>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Face({ s }: { s: Sticker }) {
  const pieces = usePieces()
  if (s.kind === 'opening') return <span className="sticker-sign" style={{ '--hue': TEMPERS[s.id].hue } as CSSProperties}><Sign temper={TEMPERS[s.id]} /></span>
  if (s.kind === 'rival') return <Portrait who={FACES[CHARACTERS.findIndex((_, i) => s.id === `level${i + 1}`)]} mood={s.got ? 'sad' : 'calm'} />
  if (s.kind === 'classic') return <Backdrop id={s.id as Classic['id']} />
  return <span className="sticker-piece">{pieces[`w${STAGES.find((x) => x.id === s.id)!.piece}`]()}</span>
}

function Album({ list }: { list: Sticker[] }) {
  const pages: [Sticker['kind'], string][] = [['opening', t('Дебюты')], ['rival', t('Соперники')], ['classic', t('Великие партии')], ['stage', t('Путь шахматиста')]]
  const [page, setPage] = useState<Sticker['kind']>('opening')
  return (
    <section>
      <h2>{t('Альбом наклеек')}</h2>
      <div className="tabs" role="group" aria-label={t('Страницы альбома')}>
        {pages.map(([kind, name]) => {
          const own = list.filter((s) => s.kind === kind)
          return <button key={kind} aria-pressed={page === kind} onClick={() => setPage(kind)}>{name} <small>{own.filter((s) => s.got).length}/{own.length}</small></button>
        })}
      </div>
      <ul className="album">
        {list.filter((s) => s.kind === page).map((s) => (
          <li key={s.id} className={s.got ? 'is-got' : undefined}>
            <a href={s.href}>
              <span className="sticker" aria-hidden="true"><Face s={s} /></span>
              <b>{nb(s.name)}</b>
              <small>{s.got ? t('наклеено') : nb(s.how)}</small>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Calendar({ p }: { p: Progress }) {
  const today = dayKey()
  const [month, setMonth] = useState(today.slice(0, 7))
  const [open, setOpen] = useState(today)
  const first = Object.keys(p.days).sort()[0]?.slice(0, 7) ?? month
  const grid = monthGrid(month)
  const title = fromDay(`${month}-01`).toLocaleDateString(lang, { month: 'long', year: 'numeric' })
  // Названия дней берём у браузера: 5 января 2026 года — понедельник.
  const names = Array.from({ length: 7 }, (_, i) => new Date(2026, 0, 5 + i, 12).toLocaleDateString(lang, { weekday: 'short' }))
  const d = p.days[open]
  const facts: [string, number][] = d ? [[t('Задачи'), d.puzzles], [t('Уроки'), d.lessons], [t('Повторение'), d.reviews], [t('Партии'), d.games], [t('Окончания'), d.endgames], [t('Зрение доски'), d.drills]] : []
  const turn = (n: number) => {
    const next = shiftMonth(month, n)
    setMonth(next)
    setOpen(next === today.slice(0, 7) ? today : `${next}-01`)
  }
  return (
    <section>
      <h2>{t('Календарь занятий')}</h2>
      <div className="calendar">
        <div>
          <header>
            <button className="btn btn-icon" aria-label={t('Прошлый месяц')} disabled={month <= first} onClick={() => turn(-1)}><Icon name="back" /></button>
            <b aria-live="polite">{title}</b>
            <button className="btn btn-icon" aria-label={t('Следующий месяц')} disabled={month >= today.slice(0, 7)} onClick={() => turn(1)}><Icon name="next" /></button>
          </header>
          <table>
            <thead><tr>{names.map((n) => <th key={n} scope="col">{n}</th>)}</tr></thead>
            <tbody>
              {grid.map((row, i) => (
                <tr key={i}>{row.map((day, k) => {
                  const level = day ? effort(p.days[day]) : 0
                  return (
                    <td key={k}>
                      {day && (
                        <button className={`day is-${level}${day === today ? ' is-today' : ''}`} aria-pressed={day === open} disabled={day > today} onClick={() => setOpen(day)}
                          aria-label={`${fromDay(day).toLocaleDateString(lang, { day: 'numeric', month: 'long' })}: ${level ? t('занимались') : t('без занятий')}`}>
                          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 38C4 30 4 12 20 2C36 12 36 30 20 38z" /></svg>
                          <span>{Number(day.slice(8))}</span>
                        </button>
                      )}
                    </td>
                  )
                })}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="calendar-day" aria-live="polite">
          <h3>{fromDay(open).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
          {d ? <dl>{facts.filter(([, n]) => n > 0).map(([name, n]) => <div key={name}><dt>{name}</dt><dd>{n}</dd></div>)}{d.rating > 0 && <div><dt>{t('Рейтинг')}</dt><dd>{d.rating}</dd></div>}</dl> : <p>{nb(open === today ? t('Сегодня ещё ничего не сделано. Хватит и одной задачи.') : t('В этот день занятий не было.'))}</p>}
        </div>
      </div>
    </section>
  )
}
