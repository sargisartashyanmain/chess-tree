import { useEffect, useMemo, useState } from 'react'
import { Chess, DEFAULT_POSITION, type Move } from 'chess.js'
import Diagram from '../Diagram'
import GameOver from '../GameOver'
import GameReview from '../GameReview'
import Workspace from '../Workspace'
import { CHARACTERS, bookMove, flavour } from '../characters'
import { ending } from '../ending'
import { levelMove } from '../engine'
import { goToTrail, newGame, playTrail } from '../game'
import { t } from '../i18n'
import { LESSONS, openingMoves } from '../lessons'
import { LEVELS, levelFor } from '../levels'
import { getProgress, recordGame, useProgress } from '../progress'
import { pathMoves, pathOf } from '../repertoire'
import type { Side } from '../state'
import { nb } from '../text'
import Portrait, { FACES, moodOf } from '../Portrait'
import Room from '../Room'
import { useSound } from '../sound'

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

export default function Play({ route: [, opening = ''] }: { route: string[] }) {
  const { games } = useProgress()
  const [setup, setSetup] = useState<Setup | null>(null)
  const [round, setRound] = useState(0)
  const [unfinished] = useState(saved)
  const [level, setLevel] = useState(suggested)
  const [from, setFrom] = useState(LESSONS[opening]?.section === 'gambits' ? opening : '')
  const [side, setSide] = useState<Side | 'random'>(() => (LESSONS[opening]?.section === 'gambits' ? LESSONS[opening].chapters[0].side : 'w'))
  const openings = Object.values(LESSONS).filter((l) => l.section === 'gambits')

  const rival = CHARACTERS[level - 1]
  const favourites = [...new Set([...rival.openings.w, ...rival.openings.b])].map((id) => LESSONS[id].name)

  function start() {
    const next: Setup = { level, side: side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side, opening: from, path: pathOf(openingMoves(from)) }
    setSetup(next)
    setRound(round + 1)
  }

  if (setup) return <Match key={round} setup={setup} onAgain={() => { setLevel(suggested()); setSetup(null); setRound(round + 1) }}
    onRematch={() => {
      // В реванше меняемся цветом. Если тренируют дебют, сторона важна: её оставляем.
      setSetup({ ...setup, side: setup.opening ? setup.side : setup.side === 'w' ? 'b' : 'w', path: pathOf(openingMoves(setup.opening)) })
      setRound(round + 1)
    }}
  />
  return (
    <main className="page play">
      <h1>{t('Партия с компьютером')}</h1>
      <p className="lead">{nb(t('Выберите соперника и начните с обычной расстановки или сразу из дебюта. После партии движок покажет ошибки.'))}</p>
      {unfinished && round === 0 && (
        <p className="weak"><span>{nb(t('Есть незаконченная партия.'))}</span><button className="btn btn-main" onClick={() => setSetup(unfinished)}>{t('Продолжить партию')}</button></p>
      )}
      <div className="play-grid">
      <form className="setup" onSubmit={(e) => { e.preventDefault(); start() }}>
        <fieldset>
          <legend>{t('Соперник')}</legend>
          <div className="rivals">
            {CHARACTERS.map((c, i) => (
              <button key={c.name} type="button" aria-pressed={level === i + 1} onClick={() => setLevel(i + 1)}>
                <Portrait who={FACES[i]} mood={level === i + 1 ? 'happy' : 'calm'} />
                <b>{c.name}</b><small>{t('Уровень {n}', { n: i + 1 })}</small>
              </button>
            ))}
          </div>
        </fieldset>
        <Room level={level} mood="happy" />
        <div className="rival-note" aria-live="polite">
          <p>{nb(rival.style)}</p>
          {favourites.length > 0 && <p className="muted">{t('Любимые дебюты:')} {favourites.join(', ')}.</p>}
          <p className="muted">{nb(rival.weak)}</p>
        </div>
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
        <a href="#/friend">{t('Игра с другом')}</a>
        <a href="#/games">{t('Разбор своих партий')}</a>
        <a href="#/board">{t('Свободная доска')}</a>
      </p>
    </main>
  )
}

function Match({ setup, onAgain, onRematch }: { setup: Setup; onAgain: () => void; onRematch: () => void }) {
  const { level, side, opening } = setup
  const rival = CHARACTERS[level - 1]
  const [game, setGame] = useState(() => playTrail(newGame(), pathMoves(setup.path)))
  const [gaveUp, setGaveUp] = useState(false)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [review, setReview] = useState(false)
  const [seen, setSeen] = useState(false)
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
    const known = bookMove(rival, chess.turn(), trail)
    const answer = known ? Promise.resolve(known) : levelMove(chess.fen(), [], LEVELS[level - 1], (list) => flavour(rival, chess.fen(), list))
    answer.then(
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

  if (review) return <GameReview moves={trail} side={side} title={t('Разбор партии')} onBack={() => setReview(false)} backName={t('К партии')} />

  const own = trail.slice(book).some((m) => m.color === side)
  function undo() {
    let n = trail.length - 1
    while (n > book && trail[n].color !== side) n--
    setGaveUp(false)
    setGame((g) => goToTrail(g, trail.slice(0, n)))
  }

  const openReview = () => {
    setSeen(true)
    setReview(true)
  }
  const mood = moodOf(trail.slice(book), side, !yours, end?.result)
  const head = end
    ? end.result === 'win' ? t('Вы победили') : end.result === 'draw' ? t('Ничья') : t('Победа соперника: {name}', { name: rival.name })
    : error ? t('Соперник не отвечает') : yours ? t('Ваш ход') : t('{name} думает', { name: rival.name })
  return (
    <Workspace
      game={game}
      title={opening ? LESSONS[opening].name : t('Партия с компьютером')}
      back={{ name: t('Новая партия'), onClick: onAgain }}
      side={side}
      active={yours && !end}
      fan={false}
      onMove={(m) => setGame((g) => playTrail(g, [...trail, m]))}
      controls={
        end ? (
          <>
            <button className="btn" onClick={onAgain}>{t('Новая партия')}</button>
            {trail.length > 0 && <button className="btn btn-main" onClick={openReview}>{t('Разобрать партию')}</button>}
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
      {end && !seen && (
        <GameOver
          result={end.result} text={end.text} moves={trail.length} onReview={trail.length ? openReview : null}
          facts={<><span><b>{Math.ceil(trail.length / 2)}</b>{t('Ходов')}</span><span className="with-face"><Portrait who={FACES[level - 1]} mood={mood} /><b>{rival.name}</b>{t('Уровень {n}', { n: level })}</span></>}
        >
          <button className="btn" onClick={onAgain}>{t('Новая партия')}</button>
          <button className="btn" onClick={onRematch}>{t('Реванш')}</button>
        </GameOver>
      )}
      <Room level={level} mood={mood} thinking={!yours && !end} />
      <div className="with-rival">
      <div className={`verdict${end?.result === 'win' ? ' is-good' : end?.result === 'loss' ? ' is-bad' : ''}`} aria-live="polite">
        <strong>{head}</strong>
        <p>{nb(end ? end.text : error ? t('Не удалось загрузить движок. Проверьте соединение и повторите.') : side === 'w' ? t('Вы играете белыми.') : t('Вы играете чёрными.'))}</p>
      </div>
      </div>
      <p className="meta">
        <span>{t('Соперник')} <b>{rival.name}</b>, {t('Уровень {n}', { n: level }).toLowerCase()}</span>
        {opening && <a href={`#/gambits/${opening}`}>{t('Открыть урок')}</a>}
      </p>
    </Workspace>
  )
}
