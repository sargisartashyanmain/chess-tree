import { useEffect, useMemo, useState } from 'react'
import { Chess, DEFAULT_POSITION, type Move } from 'chess.js'
import Diagram from '../Diagram'
import GameReview from '../GameReview'
import Workspace from '../Workspace'
import { levelMove } from '../engine'
import { goToTrail, newGame, playTrail } from '../game'
import { t } from '../i18n'
import { LESSONS, openingMoves } from '../lessons'
import { LEVELS, levelFor } from '../levels'
import { getProgress, recordGame, useProgress } from '../progress'
import { pathMoves, pathOf } from '../repertoire'
import type { Outcome, Side } from '../state'
import { nb } from '../text'
import { useOwnMove } from '../OwnMove'
import { useSound } from '../sound'

const NAMES = [
  t('Новичок: часто отдаёт фигуры'),
  t('Начинающий: видит простые угрозы'),
  t('Любитель: ошибается через несколько ходов'),
  t('Опытный любитель: ошибается реже'),
  t('Клубный игрок: наказывает за ошибки'),
  t('Сильный игрок: почти не ошибается'),
  t('Движок без поблажек'),
]

interface Setup { level: number; side: Side; opening: string; path: string }
const KEY = 'chess-game'

/** Незаконченная партия переживает закрытие страницы. */
function saved(): Setup | null {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Setup | null
    return x && LEVELS[x.level - 1] && (x.side === 'w' || x.side === 'b') && typeof x.path === 'string' ? { ...x, opening: LESSONS[x.opening] ? x.opening : '' } : null
  } catch {
    return null
  }
}
function save(x: Setup | null) {
  try {
    if (x) localStorage.setItem(KEY, JSON.stringify(x))
    else localStorage.removeItem(KEY)
  } catch {
    // Хранилище недоступно: партия живёт, пока открыта страница.
  }
}

/** Уровень по последним партиям: после победы предлагаем следующий, после двух поражений подряд — предыдущий. */
function suggested() {
  const { games, rating } = getProgress()
  const last = games.at(-1)
  if (!last) return levelFor(rating)
  if (last.result === 'win') return Math.min(LEVELS.length, last.level + 1)
  const before = games.at(-2)
  return last.result === 'loss' && before?.result === 'loss' && before.level === last.level ? Math.max(1, last.level - 1) : last.level
}

export default function Play({ opening = '' }: { opening?: string }) {
  const { games } = useProgress()
  const [setup, setSetup] = useState<Setup | null>(null)
  const [round, setRound] = useState(0)
  const [unfinished] = useState(saved)
  const [level, setLevel] = useState(suggested)
  const [from, setFrom] = useState(LESSONS[opening]?.section === 'gambits' ? opening : '')
  const [side, setSide] = useState<Side | 'random'>(() => (LESSONS[opening]?.section === 'gambits' ? LESSONS[opening].chapters[0].side : 'w'))
  const openings = Object.values(LESSONS).filter((l) => l.section === 'gambits')

  function start() {
    const next: Setup = { level, side: side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side, opening: from, path: pathOf(openingMoves(from)) }
    setSetup(next)
    setRound(round + 1)
  }

  if (setup) return <Match key={round} setup={setup} onAgain={() => { setLevel(suggested()); setSetup(null); setRound(round + 1) }} />
  return (
    <main className="page play">
      <h1>{t('Партия с компьютером')}</h1>
      <p className="lead">{nb(t('Выберите соперника и начните с обычной расстановки или сразу из дебюта. После партии движок покажет ошибки.'))}</p>
      {unfinished && round === 0 && (
        <p className="weak"><span>{nb(t('Есть незаконченная партия.'))}</span><button className="btn btn-main" onClick={() => setSetup(unfinished)}>{t('Продолжить партию')}</button></p>
      )}
      <div className="play-grid">
      <form className="setup" onSubmit={(e) => { e.preventDefault(); start() }}>
        <label className="level">
          <span>{t('Уровень соперника')}: <b>{level}</b></span>
          <input type="range" min={1} max={LEVELS.length} value={level} aria-valuetext={NAMES[level - 1]} onChange={(e) => setLevel(Number(e.target.value))} />
          <small>{nb(NAMES[level - 1])}</small>
        </label>
        <fieldset>
          <legend>{t('Ваш цвет')}</legend>
          <div className="choice">
            {([['w', t('Белые')], ['b', t('Чёрные')], ['random', t('Случайно')]] as const).map(([key, name]) => (
              <button key={key} type="button" className="btn" aria-pressed={side === key} onClick={() => setSide(key)}>{name}</button>
            ))}
          </div>
        </fieldset>
        <label>
          <span>{t('Начать с позиции')}</span>
          <select
            value={from}
            onChange={(e) => {
              setFrom(e.target.value)
              if (e.target.value) setSide(LESSONS[e.target.value].chapters[0].side)
            }}
          >
            <option value="">{t('Начальная расстановка')}</option>
            {openings.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <button className="btn btn-main btn-big">{t('Начать партию')}</button>
      </form>
      <Diagram fen={openingMoves(from).at(-1)?.after ?? DEFAULT_POSITION} side={side === 'b' ? 'b' : 'w'} />
      </div>
      <p className="meta footer">
        {games.length > 0 && <span>{t('Сыграно партий: {n}, побед: {wins}', { n: games.length, wins: games.filter((g) => g.result === 'win').length })}</span>}
        <a href="#/games">{t('Разбор своих партий')}</a>
        <a href="#/board">{t('Свободная доска')}</a>
      </p>
    </main>
  )
}

function ending(chess: Chess, side: Side): { result: Outcome; text: string } | null {
  if (chess.isCheckmate()) return chess.turn() === side ? { result: 'loss', text: t('Вам поставили мат.') } : { result: 'win', text: t('Мат на доске.') }
  if (chess.isStalemate()) return { result: 'draw', text: t('Пат.') }
  if (chess.isInsufficientMaterial()) return { result: 'draw', text: t('Материала для мата не осталось.') }
  if (chess.isThreefoldRepetition()) return { result: 'draw', text: t('Позиция повторилась трижды.') }
  if (chess.isDraw()) return { result: 'draw', text: t('Прошло 50 ходов без взятий и ходов пешек.') }
  return null
}

function Match({ setup, onAgain }: { setup: Setup; onAgain: () => void }) {
  const { level, side, opening } = setup
  const [game, setGame] = useState(() => playTrail(newGame(), pathMoves(setup.path)))
  const [gaveUp, setGaveUp] = useState(false)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [review, setReview] = useState(false)
  const { trail } = game.nodes[game.current]
  const book = openingMoves(opening).length
  const chess = useMemo(() => {
    const c = new Chess()
    for (const m of trail) c.move(m.san)
    return c
  }, [trail])
  const end = gaveUp ? { result: 'loss' as const, text: t('Вы сдались.') } : ending(chess, side)
  const yours = chess.turn() === side

  useEffect(() => {
    if (yours || end) return
    let cancelled = false
    setError(false)
    const began = Date.now()
    levelMove(chess.fen(), [], LEVELS[level - 1]).then(
      // Мгновенный ответ сбивает с толку: даём увидеть свой ход.
      async (uci) => {
        await new Promise((r) => setTimeout(r, Math.max(0, 450 - (Date.now() - began))))
        if (cancelled) return
        const move = new Chess(chess.fen()).move(uci)
        setGame((g) => playTrail(g, [...trail, move]))
      },
      () => !cancelled && setError(true),
    )
    return () => {
      cancelled = true
    }
  }, [game.current, attempt, gaveUp])

  useEffect(() => save(end ? null : { ...setup, path: pathOf(trail) }), [trail, !end])
  // Засчитываем партию один раз, даже если после мата вернуть ход и доиграть иначе.
  const [counted, setCounted] = useState(false)
  useEffect(() => {
    if (!end || counted) return
    setCounted(true)
    recordGame(level, end.result)
  }, [!end])
  useSound(end?.result ?? null)

  const rating = useOwnMove(trail, side, trail.at(-1)?.after ?? game.fen, yours && !end, book)

  if (review) return <GameReview moves={trail} side={side} title={t('Разбор партии')} onBack={() => setReview(false)} backName={t('К партии')} />

  const own = trail.slice(book).some((m) => m.color === side)
  function undo() {
    let n = trail.length - 1
    while (n > book && trail[n].color !== side) n--
    setGaveUp(false)
    setGame((g) => goToTrail(g, trail.slice(0, n)))
  }

  const head = end
    ? end.result === 'win' ? t('Вы победили') : end.result === 'draw' ? t('Ничья') : t('Победил компьютер')
    : error ? t('Соперник не отвечает') : yours ? t('Ваш ход') : t('Соперник думает')
  return (
    <Workspace
      game={game}
      title={opening ? LESSONS[opening].name : t('Партия с компьютером')}
      back={{ name: t('Новая партия'), onClick: onAgain }}
      side={side}
      active={yours && !end}
      fan={false}
      mark={rating.mark}
      qualityOf={rating.qualityOf}
      onMove={(m) => setGame((g) => playTrail(g, [...trail, m]))}
      controls={
        end ? (
          <>
            <button className="btn" onClick={onAgain}>{t('Новая партия')}</button>
            {trail.length > 0 && <button className="btn btn-main" onClick={() => setReview(true)}>{t('Разобрать партию')}</button>}
          </>
        ) : (
          <>
            <button className="btn" disabled={!own || !yours} onClick={undo}>{t('Вернуть ход')}</button>
            <button className="btn" disabled={!own} onClick={() => window.confirm(t('Сдаться и закончить партию?')) && setGaveUp(true)}>{t('Сдаться')}</button>
            {error && <button className="btn btn-main" onClick={() => setAttempt(attempt + 1)}>{t('Повторить')}</button>}
          </>
        )
      }
    >
      <div className={`verdict${end?.result === 'win' ? ' is-good' : end?.result === 'loss' ? ' is-bad' : ''}`} aria-live="polite">
        <strong>{head}</strong>
        <p>{nb(end ? end.text : error ? t('Не удалось загрузить движок. Проверьте соединение и повторите.') : side === 'w' ? t('Вы играете белыми.') : t('Вы играете чёрными.'))}</p>
      </div>
      {rating.note}
      <p className="meta">
        <span>{t('Уровень')} <b>{level}</b></span>
        {opening && <a href={`#/gambits/${opening}`}>{t('Открыть урок')}</a>}
      </p>
    </Workspace>
  )
}
