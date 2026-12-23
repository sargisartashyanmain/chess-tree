import { useEffect, useMemo, useState } from 'react'
import { Chess, type Move } from 'chess.js'
import Badge from '../Badge'
import { San } from '../San'
import Workspace from '../Workspace'
import { describe } from '../describe'
import { newGame, playTrail } from '../game'
import Rostok, { Verdict } from '../Rostok'
import { t } from '../i18n'
import { judgeMove } from '../judgeMove'
import { getProgress, recordMistake, useProgress } from '../progress'
import { QUALITY, isWeak, type Quality } from '../quality'
import { dayKey } from '../schedule'
import { playSound, useSound } from '../sound'
import type { Mistake, Progress } from '../state'
import { nb } from '../text'
import { WhyWrong } from './PuzzleTrainer'

/** Ходы задачи или null, если запись испорчена. */
export function mistakeMoves(m: Mistake): { best: Move; played: Move } | null {
  try {
    return { best: new Chess(m.fen).move(m.best), played: new Chess(m.fen).move(m.played) }
  } catch {
    return null
  }
}

/** Сначала те, которым пора, потом остальные невыученные, потом выученные. */
function order(p: Progress, skip?: string): string[] {
  const now = dayKey()
  const wait = (k: string) => p.reviews[`m:${k}`]?.due ?? '9999'
  const keys = Object.keys(p.mistakes).filter((k) => k !== skip && mistakeMoves(p.mistakes[k]))
  return keys.sort((a, b) => Number(wait(a) > now) - Number(wait(b) > now) || wait(a).localeCompare(wait(b)))
}

export default function OwnMistakes() {
  const p = useProgress()
  const [key, setKey] = useState<string | undefined>(() => order(getProgress())[0])
  const [round, setRound] = useState(0)
  if (!key || !p.mistakes[key])
    return (
      <main className="page empty">
        <Rostok feeling="think" />
        <h1>{t('Ошибки из своих партий')}</h1>
        <p className="lead">{nb(t('Пока пусто. Сыграйте с компьютером или загрузите свои партии и откройте разбор: каждая серьёзная ошибка станет здесь задачей.'))}</p>
        <p className="hero-links"><a className="btn btn-main btn-big" href="#/games">{t('Разобрать свои партии')}</a><a className="btn btn-big" href="#/play">{t('Сыграть с компьютером')}</a></p>
      </main>
    )
  return (
    <OwnSolver
      key={key + round}
      id={key}
      title={t('Ошибки из своих партий')}
      onRetry={() => setRound(round + 1)}
      onNext={() => { setKey(order(getProgress(), key)[0] ?? key); setRound(round + 1) }}
    />
  )
}

interface Props { id: string; title: string; nextLabel?: string; onNext: () => void; onRetry: () => void }

/** Позиция из своей партии: найти ход лучше сыгранного. Подходит любой сильный ход, не только первый у движка. */
export function OwnSolver({ id, title, nextLabel = t('Следующая ошибка'), onNext, onRetry }: Props) {
  const progress = useProgress()
  const [mistake] = useState(() => getProgress().mistakes[id])
  const { best, played } = useMemo(() => mistakeMoves(mistake)!, [mistake])
  const [game, setGame] = useState(() => newGame(mistake.fen))
  const [state, setState] = useState<'think' | 'check' | 'done' | 'shown'>('think')
  const [found, setFound] = useState<Quality>('best')
  const [failed, setFailed] = useState(false)
  const [wrong, setWrong] = useState<Move | null>(null)
  const [broken, setBroken] = useState(false)
  useSound(state === 'done' && !failed ? 'right' : null)

  const total = Object.keys(progress.mistakes).length
  const learned = Object.keys(progress.mistakes).filter((k) => !progress.reviews[`m:${k}`]).length

  useEffect(() => {
    if (state === 'shown') setGame((g) => playTrail(g, [best]))
  }, [state])

  function fail() {
    if (failed) return
    setFailed(true)
    recordMistake(id, false)
  }
  function win(move: Move, quality: Quality) {
    setGame((g) => playTrail(g, [move]))
    setFound(quality)
    setState('done')
    if (!failed) recordMistake(id, true)
  }
  function onMove(move: Move) {
    setWrong(null)
    setBroken(false)
    if (move.lan === best.lan || move.san.endsWith('#')) return void win(move, 'best')
    const miss = () => {
      setState('think')
      setWrong(move)
      playSound('wrong')
      fail()
    }
    if (move.lan === played.lan) {
      miss()
      return false
    }
    setState('check')
    judgeMove(move).then(
      ({ quality }) => (isWeak(quality) ? miss() : win(move, quality)),
      () => { setState('think'); setBroken(true) },
    )
    return false
  }

  const over = state === 'done' || state === 'shown'
  const [head, note] = state === 'done'
    ? failed ? [t('Теперь верно'), t('Задача вернётся завтра.')] : [t('Верно'), found === 'best' ? t('Это лучший ход.') : t('Этот ход тоже решает задачу.')]
    : state === 'shown' ? [t('Решение показано'), t('Задача вернётся завтра.')]
    : state === 'check' ? [t('Проверяем ход'), '']
    : broken ? [t('Движок не ответил'), t('Попробуйте сделать ход ещё раз.')]
    : wrong ? [wrong.lan === played.lan ? t('Так вы и сыграли') : t('Не этот ход'), t('Попробуйте другой.')]
    : [best.color === 'w' ? t('Ход белых') : t('Ход чёрных'), t('В партии здесь была ошибка. Найдите ход лучше.')]

  return (
    <Workspace
      game={game}
      title={title}
      back={{ href: '#/', name: t('Главная') }}
      side={best.color}
      active={state === 'think'}
      fan={false}
      onMove={onMove}
      controls={
        over ? (
          <>
            <button className="btn" onClick={onRetry}>{t('Решить ещё раз')}</button>
            <button className="btn btn-main" autoFocus onClick={onNext}>{nextLabel}</button>
          </>
        ) : (
          <>
            <button className="btn" disabled={state === 'check'} onClick={() => { setWrong(null); fail(); setState('shown') }}>{t('Решение')}</button>
            <button className="btn" onClick={onNext}>{t('Пропустить')}</button>
          </>
        )
      }
    >
      <Verdict tone={state === 'done' && !failed ? 'good' : wrong ? 'bad' : null} feeling={state === 'check' || state === 'shown' ? 'think' : state === 'done' && found === 'brilliant' ? 'wow' : undefined}>
        <strong>{head}</strong>
        <p>{nb(note)}</p>
      </Verdict>
      {wrong && <WhyWrong key={wrong.lan} move={wrong} />}
      {over && (
        <div className="move-note">
          {state === 'done' && found !== 'best' && <p className="move-note-head"><Badge quality={found} silent /><b>{QUALITY[found].name}</b></p>}
          <p>{t('Лучший ход:')} <b><San move={best} /></b>. {nb(describe(best))}</p>
          <p>{t('В партии было:')} <b><San move={played} /></b>.</p>
        </div>
      )}
      <p className="meta"><span>{t('Исправлено')} <b>{t('{done} из {total}', { done: learned, total })}</b></span><a href="#/mistakes">{t('Ошибки в задачах')}</a></p>
    </Workspace>
  )
}
