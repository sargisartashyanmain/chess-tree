import { useEffect, useMemo, useRef, useState } from 'react'
import type { Move } from 'chess.js'
import Diagram from '../Diagram'
import Workspace from '../Workspace'
import { newGame, playTrail } from '../game'
import Rostok, { Verdict } from '../Rostok'
import { t } from '../i18n'
import { getProgress, recordBlitz, useProgress } from '../progress'
import { PUZZLES, puzzleMoves, type Puzzle } from '../puzzles'
import { nb, plural } from '../text'
import { playSound, useSound } from '../sound'

const SECONDS = 180
const LIVES = 3

/** Начинаем с лёгких и после каждой верной поднимаем сложность. */
function pick(solved: number, used: ReadonlySet<string>): Puzzle {
  const target = Math.max(500, getProgress().rating - 400) + solved * 30
  const near = PUZZLES.filter((p) => !used.has(p.id)).sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target)).slice(0, 8)
  return near[Math.floor(Math.random() * near.length)]
}

interface Run {
  end: number
  puzzle: Puzzle
  used: ReadonlySet<string>
  solved: number
  missed: Puzzle[]
}

export default function Blitz() {
  const { blitz } = useProgress()
  const [run, setRun] = useState<Run | null>(null)
  const [result, setResult] = useState<{ solved: number; missed: Puzzle[]; best: boolean } | null>(null)
  const [left, setLeft] = useState(SECONDS)
  const over = useRef(false)

  function start() {
    over.current = false
    const puzzle = pick(0, new Set())
    setResult(null)
    setLeft(SECONDS)
    setRun({ end: Date.now() + SECONDS * 1000, puzzle, used: new Set([puzzle.id]), solved: 0, missed: [] })
  }
  function finish(solved: number, missed: Puzzle[]) {
    if (over.current) return
    over.current = true
    const best = recordBlitz(solved)
    playSound(best ? 'win' : 'draw')
    setResult({ solved, missed, best })
    setRun(null)
  }
  function answer(ok: boolean) {
    if (!run) return
    const solved = run.solved + (ok ? 1 : 0)
    const missed = ok ? run.missed : [...run.missed, run.puzzle]
    if (missed.length === LIVES) return finish(solved, missed)
    const puzzle = pick(solved, run.used)
    setRun({ ...run, solved, missed, puzzle, used: new Set(run.used).add(puzzle.id) })
  }

  useEffect(() => {
    if (!run) return
    const tick = () => {
      const s = Math.max(0, Math.ceil((run.end - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) finish(run.solved, run.missed)
    }
    const timer = setInterval(tick, 200)
    return () => clearInterval(timer)
  }, [run])

  if (run) return <Round key={run.puzzle.id} run={run} left={left} onAnswer={answer} onStop={() => finish(run.solved, run.missed)} />
  return (
    <main className="page empty">
      <Rostok feeling={!result ? 'calm' : result.best ? 'wow' : 'happy'} />
      <h1>{result ? `${result.solved} ${plural(result.solved, 'задача', 'задачи', 'задач')}` : t('Задачи на время')}</h1>
      <p className="lead">
        {result && blitz > 0
          ? result.best
            ? nb(t('Новый рекорд!'))
            : nb(t('Ваш рекорд: {n}.', { n: blitz }))
          : nb(t('Решите как можно больше за 3 минуты. Сначала задачи лёгкие, потом сложнее. После третьей ошибки попытка заканчивается.'))}
      </p>
      {!result && blitz > 0 && <p className="lead">{nb(t('Ваш рекорд: {n}.', { n: blitz }))}</p>}
      <div className="hero-links">
        <button className="btn btn-main btn-big" autoFocus onClick={start}>{result ? t('Ещё раз') : t('Начать')}</button>
        <a className="btn btn-big" href="#/puzzles">{t('Задачи без времени')}</a>
      </div>
      {result && result.missed.length > 0 && (
        <>
          <h2>{t('Где ошиблись')}</h2>
          <ul className="missed">
            {result.missed.map((p) => {
              const first = puzzleMoves(p)[0]
              return (
                <li key={p.id}><a href={`#/puzzles/${p.id}`}><Diagram fen={first.after} side={first.color === 'w' ? 'b' : 'w'} marks={[first.from, first.to]} /><span>{t('Решить спокойно')}</span></a></li>
              )
            })}
          </ul>
        </>
      )}
      <p className="muted">{nb(t('Рейтинг в этом режиме не меняется.'))}</p>
    </main>
  )
}

function Round({ run, left, onAnswer, onStop }: { run: Run; left: number; onAnswer: (ok: boolean) => void; onStop: () => void }) {
  const moves = useMemo(() => puzzleMoves(run.puzzle), [run.puzzle])
  const [game, setGame] = useState(() => newGame(run.puzzle.before))
  const [state, setState] = useState<'good' | 'bad' | null>(null)
  const step = game.nodes[game.current].trail.length
  const side = moves[1].color
  const yours = step % 2 === 1 && !state

  useEffect(() => {
    if (yours) return
    if (state) {
      const timer = setTimeout(() => onAnswer(state === 'good'), state === 'good' ? 250 : 900)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => setGame((g) => playTrail(g, moves.slice(0, step + 1))), 280)
    return () => clearTimeout(timer)
  }, [step, yours, state])

  useSound(state === 'good' ? 'right' : state === 'bad' ? 'wrong' : null)
  useEffect(() => {
    if (left > 0 && left <= 10) playSound('tick')
  }, [left])

  function onMove(move: Move) {
    const mate = move.san.endsWith('#')
    if (move.lan !== moves[step].lan && !mate) {
      setState('bad')
      return false
    }
    setGame((g) => playTrail(g, [...moves.slice(0, step), move]))
    if (step + 1 >= moves.length || mate) setState('good')
  }

  return (
    <Workspace
      heat={false}
      game={game}
      title={t('Задачи на время')}
      back={{ href: '#/', name: t('Главная') }}
      side={side}
      active={yours}
      fan={false}
      onMove={onMove}
      arrow={state === 'bad' ? moves[step] : null}
      controls={<button className="btn" onClick={onStop}>{t('Закончить')}</button>}
    >
      <p className={`clock${left <= 20 ? ' is-low' : ''}`} role="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
      <Verdict tone={state}>
        <strong>{state === 'good' ? t('Верно') : state === 'bad' ? t('Нужен был другой ход') : side === 'w' ? t('Ход белых') : t('Ход чёрных')}</strong>
      </Verdict>
      <p className="meta"><span>{t('Решено')} <b>{run.solved}</b></span><span>{t('Ошибок')} <b>{t('{done} из {total}', { done: run.missed.length + (state === 'bad' ? 1 : 0), total: LIVES })}</b></span></p>
    </Workspace>
  )
}
