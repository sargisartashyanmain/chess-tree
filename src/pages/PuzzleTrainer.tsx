import { useEffect, useMemo, useState } from 'react'
import type { Move } from 'chess.js'
import Workspace from '../Workspace'
import { newGame, playTrail } from '../game'
import { getProgress, recordPuzzle, useProgress } from '../progress'
import { pickPuzzle, puzzleMoves, type Puzzle } from '../puzzles'
import { nb } from '../text'
import { pathKey } from '../tree'
import Rostok, { Verdict } from '../Rostok'
import { t } from '../i18n'
import { playSound, useSound } from '../sound'
import Badge from '../Badge'
import { San } from '../San'
import { describe } from '../describe'
import { judgeMove } from '../judgeMove'
import { why } from '../why'
import { QUALITY, isWeak, type Quality } from '../quality'

interface Props {
  title: string
  pool: Puzzle[]
  back: string
  /** Адрес урока по этой теме. */
  lesson?: string
  /** Предлагать только задачи с ошибками, пока они не кончатся. */
  mistakes?: boolean
  /** С какой задачи начать. */
  first?: Puzzle
  /** Что сказать, если задач нет. */
  empty?: string
}

export default function PuzzleTrainer({ title, pool, back, lesson, mistakes, first, empty }: Props) {
  function pick(skip?: string) {
    const p = getProgress()
    return pickPuzzle(mistakes ? pool.filter((x) => p.puzzles[x.id] === 'fail') : pool, p, skip)
  }
  const [puzzle, setPuzzle] = useState(() => first ?? pick())
  const [round, setRound] = useState(0)

  if (!puzzle)
    return (
      <main className="page empty">
        <Rostok feeling={empty ? 'think' : 'happy'} />
        <h1>{title}</h1>
        <p className="lead">{empty ?? t('Нерешённых ошибок нет. Сюда попадают задачи, решённые с ошибкой или подсказкой.')}</p>
        <a className="btn btn-main" href="#/puzzles">{t('Решать задачи')}</a>
      </main>
    )
  return (
    <Solver
      key={puzzle.id + round}
      title={title}
      lesson={lesson}
      puzzle={puzzle}
      back={back}
      onRetry={() => setRound((r) => r + 1)}
      onNext={() => {
        setPuzzle(pick(puzzle.id))
        setRound((r) => r + 1)
      }}
    />
  )
}

interface SolverProps extends Pick<Props, 'title' | 'back' | 'lesson'> {
  puzzle: Puzzle
  /** Надпись на кнопке после решения. */
  nextLabel?: string
  onNext: () => void
  onRetry: () => void
}

export function Solver({ title, puzzle, back, lesson, nextLabel = t('Следующая задача'), onNext, onRetry }: SolverProps) {
  const progress = useProgress()
  const moves = useMemo(() => puzzleMoves(puzzle), [puzzle])
  const [game, setGame] = useState(() => newGame(puzzle.before))
  const [showing, setShowing] = useState(false)
  const [hinted, setHinted] = useState(false)
  const [failed, setFailed] = useState(false)
  const [wrong, setWrong] = useState<ReadonlySet<string>>(new Set())
  const [lastWrong, setLastWrong] = useState<Move | null>(null)
  const [finished, setFinished] = useState(false)
  const [delta, setDelta] = useState(0)

  const side = moves[1].color
  const step = game.nodes[game.current].trail.length
  const yours = step % 2 === 1 && !finished
  const active = yours && !showing

  useEffect(() => {
    if (finished || (yours && !showing)) return
    const timer = setTimeout(() => {
      setGame((g) => playTrail(g, moves.slice(0, step + 1)))
      if (step + 1 === moves.length) setFinished(true)
    }, step === 0 ? 600 : showing ? 900 : 450)
    return () => clearTimeout(timer)
  }, [step, yours, showing, finished, moves])

  useSound(finished && !failed ? 'right' : null)

  /** Первая ошибка или подсказка сразу засчитывает неудачу. */
  function fail() {
    if (failed) return
    setFailed(true)
    setDelta(recordPuzzle(puzzle.id, puzzle.rating, false))
  }

  function onMove(move: Move) {
    // В задачах на мат подходит любой мат, даже если в решении указан другой.
    const mate = move.san.endsWith('#')
    if (move.lan !== moves[step].lan && !mate) {
      setWrong((w) => new Set(w).add(pathKey(game.current, move)))
      setLastWrong(move)
      playSound('wrong')
      fail()
      return false
    }
    setLastWrong(null)
    setHinted(false)
    setGame((g) => playTrail(g, [...moves.slice(0, step), move]))
    if (step + 1 >= moves.length || mate) {
      setFinished(true)
      if (!failed) setDelta(recordPuzzle(puzzle.id, puzzle.rating, true))
    }
  }

  const [head, note] = finished
    ? showing
      ? [t('Решение показано'), t('Попробуйте повторить его сами.')]
      : failed
        ? [t('Решено не с первого раза'), t('Задача останется в разделе «Ошибки», пока не решите её чисто.')]
        : [t('Верно'), t('Решено без ошибок.')]
    : showing
      ? [t('Показываем решение'), '']
      : lastWrong
        ? [t('Не этот ход'), t('Попробуйте другой.')]
        : [side === 'w' ? t('Ход белых') : t('Ход чёрных'), step > 1 ? t('Верно, продолжайте.') : t('Найдите лучший ход.')]

  return (
    <Workspace
      game={game}
      title={title}
      back={{ href: back, name: back === '#/' ? t('Главная') : t('К списку') }}
      side={side}
      active={active}
      fan={!finished && !showing}
      onMove={onMove}
      arrow={hinted && active ? moves[step] : null}
      wrong={wrong}
      controls={
        finished ? (
          <>
            <button className="btn" onClick={onRetry}>{t('Решить ещё раз')}</button>
            <button className="btn btn-main" autoFocus onClick={onNext}>{nextLabel}</button>
          </>
        ) : (
          <>
            <button className="btn" disabled={!active || hinted} onClick={() => { setHinted(true); fail() }}>{t('Подсказка')}</button>
            <button className="btn" disabled={!active} onClick={() => { setShowing(true); setLastWrong(null); fail() }}>{t('Решение')}</button>
            <button className="btn" onClick={onNext}>{t('Пропустить')}</button>
          </>
        )
      }
    >
      <Verdict tone={finished && !failed ? 'good' : lastWrong && !finished ? 'bad' : null} feeling={showing || hinted ? 'think' : undefined}>
        <strong>{head}</strong>
        <p>{nb(note)}</p>
      </Verdict>
      {lastWrong && !finished && <WhyWrong key={lastWrong.lan} move={lastWrong} />}
      <p className="meta">
        <span>{t('Рейтинг')} <b>{progress.rating}</b>{delta !== 0 && <b className={delta > 0 ? 'up' : 'down'}> {delta > 0 ? '+' : '−'}{Math.abs(delta)}</b>}</span>
        {finished && <span>{t('Сложность')} <b>{puzzle.rating}</b></span>}
        {!finished && <a href="#/puzzles/blitz">{t('Задачи на время')}</a>}
        {lesson && <a href={lesson}>{t('Открыть урок')}</a>}
        {finished && <a href={`https://lichess.org/training/${puzzle.id}`} target="_blank" rel="noreferrer">{t('Задача на Lichess')}</a>}
      </p>
    </Workspace>
  )
}

/** Почему ход не подошёл: его качество и ответ соперника. Лучший ход не называем. */
export function WhyWrong({ move }: { move: Move }) {
  const [result, setResult] = useState<{ quality: Quality; reply?: Move; lost: boolean } | null>(null)
  useEffect(() => {
    let live = true
    judgeMove(move).then((r) => live && setResult({ quality: r.quality, reply: r.reply[0], lost: r.score <= -100_000 }), () => {})
    return () => {
      live = false
    }
  }, [move])
  if (!result) return null
  return (
    <div className="move-note">
      <p className="move-note-head"><Badge quality={result.quality} silent /><b>{QUALITY[result.quality].name}</b><span><San move={move} /></span></p>
      {isWeak(result.quality) && <p className="why">{nb(why(move, result.reply ?? null, null, result.lost).punish)}</p>}
      {result.reply && <p>{t('Лучший ответ:')} <b><San move={result.reply} /></b>. {nb(describe(result.reply))}</p>}
    </div>
  )
}
