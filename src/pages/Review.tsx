import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Move } from 'chess.js'
import { San } from '../San'
import Workspace from '../Workspace'
import { dueItems, itemRecall, lessonRecall, nextDue, type Item, type Recall } from '../due'
import { newGame, playTrail } from '../game'
import Rostok, { Verdict } from '../Rostok'
import { lang, t } from '../i18n'
import { LESSONS } from '../lessons'
import { getProgress, recordReview, useProgress } from '../progress'
import { puzzleById } from '../puzzles'
import { addDays, dayKey, fromDay } from '../schedule'
import { nb, plural } from '../text'
import { moveNumber, pathKey } from '../tree'
import { OwnSolver, mistakeMoves } from './OwnMistakes'
import { Solver } from './PuzzleTrainer'
import { playSound, useSound } from '../sound'

/** Столько повторений в одном подходе. */
const SESSION = 10

export function dayName(day: string) {
  if (day === addDays(dayKey(), 1)) return t('завтра')
  return fromDay(day).toLocaleDateString(lang, { day: 'numeric', month: 'long' })
}

/** Повторение по расписанию или проверка одного варианта, если он указан в адресе. */
export default function ReviewPage({ route: [, lessonId, chapterId] }: { route: string[] }) {
  const lesson = lessonId ? LESSONS[lessonId] : undefined
  const chapter = lesson?.section === 'gambits' ? lesson.chapters.find((c) => c.id === chapterId) : undefined
  if (lesson && chapter) return <Single recall={lessonRecall(lesson, chapter)} />
  return <Session />
}

function Single({ recall }: { recall: Recall }) {
  const [round, setRound] = useState(0)
  return (
    <RecallBoard
      key={round}
      recall={recall}
      back={{ href: recall.source, name: t('К уроку') }}
      onRetry={() => setRound(round + 1)}
      next={<a className="btn btn-main" href={recall.source}>{t('Вернуться к уроку')}</a>}
    />
  )
}

function Session() {
  const progress = useProgress()
  const [queue, setQueue] = useState<Item[]>(() => dueItems(getProgress()).slice(0, SESSION))
  const [at, setAt] = useState(0)
  const [round, setRound] = useState(0)
  const item = queue[at]
  const recall = useMemo(() => (item && item.kind !== 'puzzle' && item.kind !== 'own' ? itemRecall(getProgress(), item, t('Мой репертуар')) : null), [item])
  const mistake = item?.kind === 'own' ? progress.mistakes[item.key.slice(2)] : undefined
  const own = Boolean(mistake && mistakeMoves(mistake))
  const title = t('Повторение: {n} из {total}', { n: at + 1, total: queue.length })
  const next = () => {
    setAt(at + 1)
    setRound(0)
  }

  // Вариант могли удалить из репертуара: такой пропускаем.
  useEffect(() => {
    if (item?.kind === 'own' ? !own : item && item.kind !== 'puzzle' && !recall) next()
  }, [item, recall])

  if (item?.kind === 'puzzle')
    return <Solver key={item.key + round} title={title} puzzle={puzzleById(item.key.slice(2))} back="#/" nextLabel={t('Дальше')} onNext={next} onRetry={() => setRound(round + 1)} />
  if (item?.kind === 'own' && own)
    return <OwnSolver key={item.key + round} id={item.key.slice(2)} title={title} nextLabel={t('Дальше')} onNext={next} onRetry={() => setRound(round + 1)} />
  if (item && recall)
    return (
      <RecallBoard
        key={item.key + round}
        recall={recall}
        title={title}
        back={{ href: '#/', name: t('Главная') }}
        onRetry={() => setRound(round + 1)}
        next={<button className="btn btn-main" autoFocus onClick={next}>{t('Дальше')}</button>}
      />
    )

  const left = dueItems(progress)
  const soon = nextDue(progress)
  return (
    <main className="page empty">
      <Rostok feeling={queue.length ? 'happy' : 'calm'} />
      <h1>{queue.length ? t('Повторение закончено') : t('Повторение')}</h1>
      <p className="lead">
        {queue.length > 0 && <>{nb(`${t('Повторено:')} ${queue.length} ${plural(queue.length, 'позиция', 'позиции', 'позиций')}.`)} </>}
        {left.length > 0
          ? nb(t('Ещё ждут: {n}. Можно продолжить сейчас или вернуться позже.', { n: left.length }))
          : soon
            ? nb(t('На сегодня всё. Следующее повторение: {day}.', { day: dayName(soon) }))
            : nb(t('Пока повторять нечего. Изучите вариант дебюта, и завтра сайт предложит сыграть его по памяти. Задачи с ошибками тоже попадут сюда.'))}
      </p>
      <p className="hero-links">
        {left.length > 0 && <button className="btn btn-main" onClick={() => { setQueue(left.slice(0, SESSION)); setAt(0); setRound(0) }}>{queue.length ? t('Продолжить') : t('Начать')}</button>}
        <a className={`btn${left.length ? '' : ' btn-main'}`} href="#/gambits">{t('Открыть дебюты')}</a>
      </p>
      <p className="muted">{nb(t('Верный ответ отодвигает повторение: 1 день, 3 дня, неделя, 16 дней, 35 дней, 90 дней. После ошибки счёт начинается заново.'))}</p>
    </main>
  )
}

interface BoardProps {
  recall: Recall
  title?: string
  back: { name: string; href?: string; onClick?: () => void }
  /** Куда вернуться, если источник варианта — эта же страница. */
  onSource?: () => void
  next: ReactNode
  onRetry: () => void
}

/** Соперник ходит сам, свои ходы человек вспоминает. */
export function RecallBoard({ recall, title = recall.title, back, onSource, next, onRetry }: BoardProps) {
  const { moves, notes, side } = recall
  const [game, setGame] = useState(() => newGame(moves[0].before))
  const [failed, setFailed] = useState(false)
  const [hint, setHint] = useState(false)
  const [other, setOther] = useState<Move | null>(null)
  const [wrong, setWrong] = useState<ReadonlySet<string>>(new Set())
  const step = game.nodes[game.current].trail.length
  const finished = step === moves.length
  const yours = !finished && step >= recall.start && moves[step].color === side

  useEffect(() => {
    if (finished || yours) return
    const timer = setTimeout(() => setGame((g) => playTrail(g, moves.slice(0, step + 1))), step < recall.start ? 260 : 500)
    return () => clearTimeout(timer)
  }, [step, yours, finished])

  // Если свой ход был последним или последним ответил соперник, вариант пройден.
  useEffect(() => {
    if (finished) recordReview(recall.key, !failed)
  }, [finished])
  useSound(finished && !failed ? 'right' : null)

  function onMove(move: Move) {
    if (move.lan === moves[step].lan) {
      setHint(false)
      setOther(null)
      setGame((g) => playTrail(g, moves.slice(0, step + 1)))
      return
    }
    setWrong((w) => new Set(w).add(pathKey(game.current, move)))
    if (recall.known([...moves.slice(0, step), move])) setOther(move)
    else {
      setOther(null)
      setFailed(true)
      setHint(true)
      playSound('wrong')
    }
    return false
  }

  const last = moves[step - 1]
  const [head, note] = finished
    ? failed
      ? [t('Вариант пройден с ошибкой'), t('Он вернётся завтра.')]
      : [t('Верно, вариант помните'), t('Следующий раз — через несколько дней.')]
    : other
      ? [t('Это другой вариант'), t('Ход тоже есть в уроке, но сейчас повторяем не его. Ошибкой не считается.')]
      : hint
        ? [t('В варианте другой ход'), t('Нужный ход показан стрелкой. Сделайте его, чтобы продолжить.')]
        : yours
          ? [t('Ваш ход'), t('Вспомните, что играли в уроке.')]
          : [t('Соперник ходит'), '']

  return (
    <Workspace
      game={game}
      title={title}
      back={back}
      side={side}
      active={yours}
      fan={false}
      onMove={onMove}
      arrow={hint && yours ? moves[step] : null}
      wrong={wrong}
      controls={
        finished ? (
          <>
            <button className="btn" onClick={onRetry}>{t('Повторить ещё раз')}</button>
            {next}
          </>
        ) : (
          <>
            <button className="btn" disabled={!yours || hint} onClick={() => { setHint(true); setFailed(true); setOther(null) }}>{t('Показать ход')}</button>
            {onSource ? <button className="btn" onClick={onSource}>{t('Показать в дереве')}</button> : <a className="btn" href={recall.source}>{recall.key.startsWith('my:') ? t('Показать в дереве') : t('Открыть урок')}</a>}
          </>
        )
      }
    >
      {recall.name && <p className="variant"><span>{nb(recall.name)}</span></p>}
      <Verdict tone={finished && !failed ? 'good' : hint && !other ? 'bad' : null}>
        <strong>{head}</strong>
        <p>{nb(note)}</p>
      </Verdict>
      {last && notes[step - 1] && step >= recall.start && (
        <p className="recall-note"><b><span className="num">{moveNumber(last)}</span> <San move={last} /></b> {nb(notes[step - 1]!)}</p>
      )}
    </Workspace>
  )
}
