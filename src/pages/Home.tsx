import { useEffect, useState } from 'react'
import Diagram from '../Diagram'
import { San } from '../San'
import { ENDGAMES } from '../data/endgames'
import { GAMBITS } from '../data/gambits'
import { STAGES, stageFor } from '../data/roadmap'
import { ENDGAME, MIDDLEGAME } from '../data/themes'
import { LESSONS, chapterKey, solved, studied, type Lesson } from '../lessons'
import { resetProgress, useProgress } from '../progress'
import { PUZZLES, byTheme } from '../puzzles'
import { href } from '../router'
import { nb } from '../text'
import { moveNumber } from '../tree'
import { Cards } from './lists'
import { t } from '../i18n'

/** Живой показ урока: доска сама проигрывает ближайший неизученный вариант. */
function Demo({ lesson, at }: { lesson: Lesson; at: number }) {
  const { moves, notes, side } = lesson.chapters[at]
  const [step, setStep] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? moves.length : 0))
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setStep((s) => (s < moves.length ? s + 1 : 0)), step === moves.length ? 5000 : 2200)
    return () => clearTimeout(timer)
  }, [step, moves])
  const move = moves[step - 1]
  return (
    <a className="demo" href={href(lesson.section, lesson.id)} aria-label={t('Открыть урок: {name}', { name: lesson.name })}>
      <Diagram fen={move?.after ?? lesson.chapters[at].fen} side={side} marks={move ? [move.from, move.to] : []} />
      <span className="demo-note">
        {move ? <><b>{moveNumber(move)} <San move={move} /></b> {nb(notes[step - 1] ?? '')}</> : <b>{lesson.name}</b>}
      </span>
    </a>
  )
}

export default function Home() {
  const p = useProgress()
  const failed = PUZZLES.filter((x) => p.puzzles[x.id] === 'fail').length
  const right = PUZZLES.filter((x) => p.puzzles[x.id] === 'ok').length
  const started = p.rated > 0 || Object.keys(p.lessons).length > 0 || Object.keys(p.endgames).length > 0

  const sections = [
    { to: 'gambits', name: t('Гамбиты'), all: t('Все гамбиты'), ids: GAMBITS.map((g) => g.id) },
    { to: 'middlegame', name: t('Миттельшпиль'), all: t('Все приёмы'), ids: MIDDLEGAME.map((t) => t.id) },
    { to: 'endgame', name: t('Эндшпиль'), all: t('Все окончания'), ids: [...ENDGAMES.map((e) => e.id), ...ENDGAME.map((t) => t.id)] },
  ].map((s) => {
    const left = (id: string) => {
      const l = LESSONS[id]
      return studied(p, id) < l.keys.length || (l.tasks ? solved(p, l.tasks) < byTheme(l.tasks).length : !p.endgames[id])
    }
    const total = s.ids.reduce((n, id) => n + LESSONS[id].keys.length, 0)
    return { ...s, total, done: s.ids.reduce((n, id) => n + studied(p, id), 0), next: [...s.ids.filter(left), ...s.ids.filter((id) => !left(id))].slice(0, 4) }
  })

  // Продолжаем начатый урок, а если такого нет — первый неизученный.
  const ids = sections.flatMap((s) => s.ids)
  const open = ids.filter((id) => studied(p, id) < LESSONS[id].keys.length)
  const lesson = LESSONS[open.find((id) => studied(p, id) > 0) ?? open[0] ?? ids[0]]
  const at = Math.max(0, lesson.chapters.findIndex((c) => !p.lessons[chapterKey(lesson, c)]))

  return (
    <main className="page home">
      <section className="hero">
        <div>
          <h1>{t('Шахматы ход за ходом')}</h1>
          <p className="lead">{nb(t('Каждый ход урока показан и объяснён. Дальше — задачи из настоящих партий и окончания против компьютера.'))}</p>
          <div className="hero-links">
            <a className="btn btn-main btn-big" href={href(lesson.section, lesson.id)}>{studied(p, lesson.id) > 0 ? t('Продолжить') : t('Начать')}: {lesson.name}</a>
            {p.test || p.rated > 0 ? <a className="btn btn-big" href={href('puzzlest(')}>{t('Решать задачи')}</a> : <a className="btn btn-big" href={href(')test')}>{t('Узнать свой рейтинг')}</a>}
          </div>
          <p className="meta">
            <span>{t('Рейтинг')} <b>{p.rating}</b></span>
            <span>{t('Решено задач: {done} из {total}', { done: right, total: PUZZLES.length })}</span>
            <a href={href('board')}>{t('Свободная доска')}</a>
            {failed > 0 && <a href={href('mistakes')}>{t('Повторить ошибки: {n}', { n: failed })}</a>}
          </p>
        </div>
        <Demo key={`${lesson.id}${at}`} lesson={lesson} at={at} />
      </section>

      <a className="home-road" href={href('roadmap')}>
        <span><b>{t('Путь шахматиста')}</b>{nb(t(stageFor(p.rating).text))}</span>
        <ol>{STAGES.map((s) => <li key={s.id} aria-current={(p.test || p.rated > 0) && s === stageFor(p.rating) ? 'step' : undefined}><b>{t(s.name)}</b> {s.range}</li>)}</ol>
      </a>

      {sections.map((s) => (
        <section key={s.to}>
          <header className="section-head">
            <h2>{s.name}</h2>
            <span>{t('изучено {done} из {total}', { done: s.done, total: s.total })}</span>
            <a href={href(s.to)}>{s.all}</a>
          </header>
          <Cards ids={s.next} />
        </section>
      ))}

      <p className="meta footer">
        <span>{nb(t('Прогресс хранится в этом браузере.'))}</span>
        {started && (
          <button className="link" onClick={() => window.confirm(t('Стереть рейтинг и весь прогресс? Вернуть их не получится.')) && resetProgress()}>
            {t('Стереть прогресс')}
          </button>
        )}
      </p>
    </main>
  )
}
