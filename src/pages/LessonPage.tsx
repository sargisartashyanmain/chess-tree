import { useEffect, useMemo, useRef, useState } from 'react'
import type { Move } from 'chess.js'
import Analysis from '../Analysis'
import Board from '../Board'
import MoveTree from '../MoveTree'
import { Icon } from '../Icon'
import { PieceIcon, San } from '../San'
import Screen from '../Screen'
import { GROUPS } from '../data/theory'
import { boardKey } from '../drawing'
import { planAt, type Step } from '../plans'
import { TEMPERS } from '../temper'
import { goToTrail, playTrail } from '../game'
import { branchName, chapterKey, fork, lessonTree, type Lesson } from '../lessons'
import { recordLesson, setRepertoire, useProgress } from '../progress'
import { addLine, pathOf } from '../repertoire'
import { href } from '../router'
import { nb } from '../text'
import { moveNumber } from '../tree'
import { t } from '../i18n'

type Tab = 'answers' | 'tree' | 'notes'
const BACK = { gambits: t('Дебюты'), middlegame: t('Миттельшпиль'), endgame: t('Эндшпиль') }

/** Какие планы показывать: выбор держится, пока человек ходит по урокам. */
let kept = { mine: false, theirs: false }

/** Урок: ходы показываются и объясняются, угадывать ничего не нужно. */
export default function LessonPage({ lesson, chapterId }: { lesson: Lesson; chapterId?: string }) {
  const { lessons, repertoire } = useProgress()
  // Адрес может вести сразу к варианту: так открывают урок с карты дебюта.
  const wanted = Math.max(0, lesson.chapters.findIndex((c) => c.id === chapterId))
  const [index, setIndex] = useState(wanted)
  const [step, setStep] = useState(() => (wanted ? fork(lesson, lesson.chapters[wanted]) : 0))
  const [flipped, setFlipped] = useState(false)
  /** Ходы, сделанные на доске в сторону от урока. */
  const [off, setOff] = useState<Move[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const gambit = lesson.section === 'gambits'
  const [tab, setTab] = useState<Tab>(gambit && !chapterId ? 'answers' : 'tree')
  const [hover, setHover] = useState<Move[] | null>(null)
  const chapter = lesson.chapters[index]
  const [plans, setPlans] = useState(kept)
  const { moves, notes } = chapter
  const last = off.at(-1) ?? moves[step - 1]
  const atEnd = step === moves.length

  const fen = last?.after ?? chapter.fen
  const rival = chapter.side === 'w' ? 'b' : 'w'
  const mine = gambit && plans.mine ? planAt(lesson.id, chapter.side, fen) : null
  const theirPlan = gambit && plans.theirs ? planAt(lesson.id, rival, fen) : null
  const show = (patch: Partial<typeof kept>) => setPlans((kept = { ...plans, ...patch }))

  const game = useMemo(() => {
    const trail = [...moves.slice(0, step), ...off]
    const book = lessonTree(lesson, chapter)
    return off.length ? playTrail(book, trail) : goToTrail(book, trail)
  }, [lesson, chapter, moves, step, off])
  const text = useRef<HTMLOListElement>(null)
  const tabs = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (atEnd) recordLesson(chapterKey(lesson, chapter))
  }, [atEnd, chapter])

  // Прокручиваем только сам текст, чтобы страница на телефоне не прыгала.
  useEffect(() => {
    const list = text.current
    const row = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list) return
    list.scrollTo({ top: row ? row.offsetTop - list.clientHeight / 2 + row.clientHeight / 2 : 0, behavior: 'smooth' })
  }, [step, index, tab])

  function open(i: number, at = 0) {
    setIndex(i)
    setStep(at)
    setOff([])
  }

  function back() {
    if (off.length) setOff(off.slice(0, -1))
    else setStep((s) => Math.max(0, s - 1))
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowLeft') back()
      else if (e.key === 'ArrowRight') off.length || setStep((s) => Math.min(moves.length, s + 1))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [moves, off])

  /** Нажатие в дереве может вести в другой вариант: открываем тот, где есть этот ход. */
  function jump(trail: Move[]) {
    const has = (i: number) =>
      lesson.chapters[i].fen === chapter.fen && trail.every((m, k) => lesson.chapters[i].moves[k]?.lan === m.lan)
    const found = has(index) ? index : lesson.chapters.findIndex((_, i) => has(i))
    if (found >= 0) open(found, trail.length)
    else setOff(trail.slice(step))
  }

  /** Ход на доске: по уроку, если он там есть, иначе — в сторону с разбором движка. */
  function play(move: Move) {
    jump([...moves.slice(0, step), ...off, move])
  }

  function choose(i: number) {
    open(i, fork(lesson, lesson.chapters[i]))
    setTab('tree')
    // На телефоне список ниже доски: возвращаемся к ней.
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function showAnswers() {
    setTab('answers')
    if (matchMedia('(max-width: 900px)').matches) tabs.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const note = step === 0 ? (chapter.setup ?? lesson.idea) : notes[step - 1]
  const practice = lesson.tasks ? t('Решать задачи') : t('Разыграть с компьютером')
  const position = [...moves.slice(0, step), ...off]
  const theirs = (position.length % 2 === 0) === (chapter.fen.split(' ')[1] !== chapter.side)
  const ahead = hover && hover.length === position.length + 1 && position.every((m, i) => hover[i].lan === m.lan) ? [hover.at(-1)!] : []
  const TABS: [Tab, string][] = [...(gambit ? [['answers', t('Ответы соперника')] as [Tab, string]] : []), ['tree', t('Дерево')], ['notes', t('Конспект')]]

  return (
    <Screen
      title={lesson.name}
      temper={TEMPERS[lesson.id]}
      back={{ href: href(lesson.section), name: BACK[lesson.section] }}
      board={
        <Board
          fen={last?.after ?? chapter.fen}
          lastMove={last}
          flipped={(chapter.side === 'b') !== flipped}
          selected={selected}
          onSelect={setSelected}
          onMove={play}
          arrows={ahead}
          plans={[...(mine ?? []).map((s) => ({ path: s.path, mine: true })), ...(theirPlan ?? []).map((s) => ({ path: s.path, mine: false }))]}
        />
      }
      drawId={boardKey(last?.after ?? chapter.fen)}
      controls={
        <>
          <button className="btn" disabled={step === 0 && !off.length} onClick={back}><Icon name="back" />{t('Назад')}</button>
          {off.length > 0 ? (
            <button className="btn btn-main" onClick={() => setOff([])}>{t('Вернуться к уроку')}</button>
          ) : !atEnd ? (
            <button className="btn btn-main" onClick={() => setStep(step + 1)}>{t('Дальше')}<Icon name="next" /></button>
          ) : index + 1 < lesson.chapters.length ? (
            <button className="btn btn-main" onClick={() => (gambit ? choose(index + 1) : open(index + 1))}>{gambit ? t('Следующий вариант') : t('Следующий пример')}</button>
          ) : (
            <a className="btn btn-main" href={href(lesson.section, lesson.id, 'practice')}>{practice}</a>
          )}
          <button className="btn btn-icon" aria-label={t('Перевернуть доску')} title={t('Перевернуть доску')} onClick={() => setFlipped((f) => !f)}><Icon name="flip" /></button>
        </>
      }
      side={
        <>
          <div className="tabs" ref={tabs} role="group" aria-label={t('Что показать')}>
            {TABS.map(([key, name]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{name}</button>)}
            {gambit && <a className="tab-map" href={href('gambits', lesson.id, 'map')}><Icon name="map" />{t('Карта')}</a>}
          </div>
          {tab === 'tree' && (
            <MoveTree
              game={game}
              label={gambit ? (t) => nb(branchName(lesson, chapter, t)) : undefined}
              forkTitle={theirs ? t('Соперник может ответить') : t('Здесь можно сыграть')}
              rootLabel={gambit ? t('Начало') : t('Позиция')}
              onPlay={jump}
              onHover={setHover}
            />
          )}
          {tab === 'answers' && (
            <div className="answers">
              {GROUPS.map((g) => {
                const rows = lesson.chapters.map((c, i) => ({ c, i })).filter(({ c }) => c.group === g.id)
                return rows.length > 0 && (
                  <section key={g.id}>
                    <h2>{t(g.name)}</h2>
                    <ul>
                      {rows.map(({ c, i }) => {
                        const done = lessons[chapterKey(lesson, c)]
                        return (
                          <li key={c.id}>
                            <button aria-current={i === index || undefined} onClick={() => choose(i)}>
                              <b>{nb(c.name)}</b>
                              <span>{nb(c.answer!)}</span>
                              {done && <small>{t('изучено')}</small>}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                )
              })}
            </div>
          )}
          {tab === 'notes' && (
            <ol className="transcript" ref={text}>
              <li className="transcript-intro">
                <p>{nb(lesson.idea)}</p>
                {lesson.points.length > 0 && (
                  <dl>{lesson.points.map((p) => <div key={p.title}><dt>{p.title}</dt><dd>{nb(p.text)}</dd></div>)}</dl>
                )}
              </li>
              {moves.map((m, i) => (
                <li key={i}>
                  <button aria-current={i === step - 1 && !off.length ? 'step' : undefined} onClick={() => open(index, i + 1)}>
                    <b><span className="num">{moveNumber(m)}</span> <San move={m} /></b>
                    <span>{notes[i] ? nb(notes[i]!) : ''}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </>
      }
    >
      {gambit ? (
        <p className="variant"><span>{nb(chapter.name)}</span><button className="link" onClick={showAnswers}>{t('Другой вариант')}</button></p>
      ) : lesson.chapters.length > 1 && (
        <div className="examples" role="group" aria-label={t('Примеры')}>
          {lesson.chapters.map((c, i) => <button key={c.id} aria-pressed={i === index} onClick={() => open(i)}>{c.name}</button>)}
        </div>
      )}
      <div className="note" aria-live="polite">
        {last && <strong><span className="num">{moveNumber(last)}</span> <San move={last} /></strong>}
        {off.length ? <Analysis move={off.at(-1)!} side={chapter.side} onReply={play} /> : <p>{note ? nb(note) : ''}</p>}
      </div>
      {gambit && (
        <div className="plans">
          <div className="plans-head" role="group" aria-label={t('Планы на доске')}>
            <button className="is-mine" aria-pressed={plans.mine} onClick={() => show({ mine: !plans.mine })}><Swatch />{t('Мой план')}</button>
            <button aria-pressed={plans.theirs} onClick={() => show({ theirs: !plans.theirs })}><Swatch />{t('План соперника')}</button>
          </div>
          {mine && <Plan steps={mine} name={t('Мой план')} mine />}
          {theirPlan && <Plan steps={theirPlan} name={t('План соперника')} />}
        </div>
      )}
      {gambit && (
        <p className="meta">
          <a href={href('review', lesson.id, chapter.id)}>{t('Сыграть по памяти')}</a>
          <a href={href('play', lesson.id)}>{t('Партия с компьютером')}</a>
          {pathOf(moves) in repertoire[chapter.side] ? (
            <a href={href('repertoire', chapter.side)}>{t('В моём репертуаре')}</a>
          ) : (
            <button className="link" onClick={() => setRepertoire(chapter.side, addLine(repertoire[chapter.side], moves, notes))}>{t('Добавить в репертуар')}</button>
          )}
        </p>
      )}
      <p className="meta">
        {!off.length && <span>{nb(t('Любой другой ход сделайте на доске: движок его разберёт.'))}</span>}
        {!(atEnd && index + 1 === lesson.chapters.length) && <a href={href(lesson.section, lesson.id, 'practice')}>{practice}</a>}
      </p>
    </Screen>
  )
}

const Swatch = () => <svg viewBox="0 0 22 12" aria-hidden="true"><path d="M1 4.500h11V1l9 5-9 5V7.500H1z" /></svg>

/** План списком: что впереди и что уже сделано. */
function Plan({ steps, name, mine = false }: { steps: Step[]; name: string; mine?: boolean }) {
  if (!steps.length) return <p className="muted">{nb(t('Фигуры разошлись: дальше действуйте по позиции.'))}</p>
  return (
    <ul className={`todo${mine ? ' is-mine' : ''}`} aria-label={name}>
      {steps.map((s) => (
        <li key={s.piece + s.path.at(-1)} className={s.done ? 'is-done' : undefined}>
          {s.castle ? t('рокировка') : <>{s.piece !== 'P' && <PieceIcon piece={s.piece} />}{(s.done ? s.path : s.path.slice(1)).join(' – ')}</>}
          {s.done && <><Icon name="check" /><span className="sr-only">{t('сделано')}</span></>}
        </li>
      ))}
    </ul>
  )
}
