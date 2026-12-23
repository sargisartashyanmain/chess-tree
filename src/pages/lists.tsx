import type { CSSProperties, ReactNode } from 'react'
import Diagram from '../Diagram'
import { ENDGAMES } from '../data/endgames'
import { GAMBITS } from '../data/gambits'
import { OPENINGS } from '../data/openings'
import { ENDGAME, MIDDLEGAME } from '../data/themes'
import { LESSONS, diagram, solved, studied } from '../lessons'
import { useProgress } from '../progress'
import { byTheme } from '../puzzles'
import { href } from '../router'
import { Mood, Sign } from '../Mood'
import { TEMPERS } from '../temper'
import { nb } from '../text'
import { t } from '../i18n'

/** Свой цвет у каждого урока: соседние обложки далеко друг от друга по цветовому кругу. */
const ORDER = Object.keys(LESSONS)
const hue = (id: string) => Math.round(ORDER.indexOf(id) * 137.5 + 150) % 360

/** Обложка урока: название и главная позиция. Ниже отдельно изучение, отдельно закрепление. */
export function LessonCard({ id }: { id: string }) {
  const p = useProgress()
  const l = LESSONS[id]
  const read = studied(p, id)
  const total = l.keys.length
  const { fen, side } = diagram(l)
  const learn = href(l.section, id)
  const temper = TEMPERS[id]
  return (
    <li className="card">
      <div className="cover" style={{ '--hue': temper?.hue ?? hue(id) } as CSSProperties}>
        <div className="cover-text">
          <h3><a href={learn}>{nb(l.name)}</a></h3>
          {temper && <><Sign temper={temper} /><Mood temper={temper} /></>}
        </div>
        <Diagram fen={fen} side={side} />
      </div>
      <div className="card-text">
        <p>{nb(l.idea)}</p>
        <div className="card-links">
          <a className={`btn${read < total ? ' btn-main' : ''}`} href={learn}>{t('Изучить')} <small>{read === total ? t('готово') : t('{done} из {total}', { done: read, total })}</small></a>
          <a className={`btn${read === total ? ' btn-main' : ''}`} href={href(l.section, id, 'practice')}>
            {l.tasks ? <>{t('Задачи')} <small>{t('{done} из {total}', { done: solved(p, l.tasks), total: byTheme(l.tasks).length })}</small></> : <>{t('Разыграть')} {p.endgames[id] && <small>{t('готово')}</small>}</>}
          </a>
        </div>
      </div>
    </li>
  )
}

export const Cards = ({ ids }: { ids: string[] }) => <ul className="cards">{ids.map((id) => <LessonCard key={id} id={id} />)}</ul>

function Page({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <main className="page">
      <h1>{title}</h1>
      <p className="lead">{nb(lead)}</p>
      {children}
    </main>
  )
}

export const GambitList = () => (
  <Page title={t('Дебюты')} lead={t('В уроке каждый ход показан и объяснён, разобраны и другие ответы соперника. Задачи взяты из партий, где играли этот дебют.')}>
    <p className="pages-links">
      <a className="btn" href="#/repertoire">{t('Мой репертуар')}</a>
      <a className="btn" href="#/review">{t('Повторение')}</a>
      <a className="btn" href="#/games">{t('Разбор своих партий')}</a>
    </p>
    <h2>{t('Обычные дебюты')}</h2>
    <Cards ids={OPENINGS.map((g) => g.id)} />
    <h2>{t('Гамбиты за белых')}</h2>
    <Cards ids={GAMBITS.filter((g) => g.side === 'w').map((g) => g.id)} />
    <h2>{t('Гамбиты за чёрных')}</h2>
    <Cards ids={GAMBITS.filter((g) => g.side === 'b').map((g) => g.id)} />
  </Page>
)

export const MiddlegameList = () => (
  <Page title={t('Миттельшпиль')} lead={t('Сначала посмотрите, как работает приём, на разобранных примерах. Потом решайте задачи на него.')}>
    <Cards ids={MIDDLEGAME.map((t) => t.id)} />
  </Page>
)

export const EndgameList = () => (
  <Page title={t('Эндшпиль')} lead={t('Изучите метод по шагам, а потом разыграйте ту же позицию с компьютером или решайте задачи.')}>
    <h2>{t('Классические окончания')}</h2>
    <Cards ids={ENDGAMES.map((e) => e.id)} />
    <h2>{t('Окончания по фигурам и приёмам')}</h2>
    <Cards ids={ENDGAME.map((t) => t.id)} />
  </Page>
)
