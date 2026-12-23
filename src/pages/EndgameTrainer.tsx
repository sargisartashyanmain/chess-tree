import { useEffect, useMemo, useState } from 'react'
import { Chess, type Move } from 'chess.js'
import Workspace from '../Workspace'
import type { Endgame } from '../data/endgames'
import { bestMove } from '../engine'
import { goToTrail, newGame, playTrail } from '../game'
import { recordEndgame } from '../progress'
import { nb } from '../text'
import { Verdict } from '../Rostok'
import { t } from '../i18n'
import { useSound } from '../sound'
import { useOwnMove } from '../OwnMove'

const GOALS = { mate: t('Поставьте мат'), promote: t('Проведите пешку в ферзи'), draw: t('Удержите ничью') }
/** Столько ходов нужно продержаться, если соперник не соглашается на ничью. */
const HOLD = 20

type Result = { ok: boolean; text: string }

function outcome(chess: Chess, e: Endgame, moves: Move[], score: number | null): Result | null {
  if (chess.isCheckmate()) {
    const ok = chess.turn() !== e.side
    return { ok, text: ok ? t('Мат на доске.') : t('Вам поставили мат.') }
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
    const why = chess.isStalemate()
      ? t('Пат.')
      : chess.isInsufficientMaterial()
        ? t('Материала для мата не осталось.')
        : chess.isThreefoldRepetition()
          ? t('Позиция повторилась трижды.')
          : t('Прошло 50 ходов без взятий и ходов пешек.')
    return { ok: e.goal === 'draw', text: `${t('Ничья.')} ${why}` }
  }
  // Дальше судим по оценке движка сразу после его ответа.
  if (score === null || chess.turn() !== e.side) return null
  if (e.goal === 'promote' && moves.some((m) => m.color === e.side && m.promotion) && score >= 500)
    return { ok: true, text: t('Пешка прошла, дальше выигрыш простой.') }
  if (e.goal === 'draw' && moves.filter((m) => m.color === e.side).length >= HOLD && score > -150)
    return { ok: true, text: t('Вы продержались {n} ходов, соперник ничего не добился.', { n: HOLD }) }
  return null
}

export default function EndgameTrainer({ endgame: e, next }: { endgame: Endgame; next: Endgame | undefined }) {
  const [game, setGame] = useState(() => newGame(e.fen))
  const [score, setScore] = useState<number | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const { trail } = game.nodes[game.current]
  const chess = useMemo(() => {
    const c = new Chess(e.fen)
    for (const m of trail) c.move(m.san)
    return c
  }, [trail, e.fen])
  const result = outcome(chess, e, trail, score)
  const yours = chess.turn() === e.side

  useEffect(() => {
    if (yours || result) return
    let cancelled = false
    setError(false)
    bestMove(e.fen, trail.map((m) => m.lan)).then(
      ({ uci, score }) => {
        if (cancelled) return
        const c = new Chess(trail.at(-1)?.after ?? e.fen)
        const move = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
        setScore(-score)
        setGame((g) => playTrail(g, [...trail, move]))
      },
      () => !cancelled && setError(true),
    )
    return () => {
      cancelled = true
    }
  }, [game.current, attempt])

  useEffect(() => {
    if (result?.ok) recordEndgame(e.id)
  }, [result?.ok])
  useSound(result ? (result.ok ? 'win' : 'loss') : null)

  const rating = useOwnMove(trail, e.side, trail.at(-1)?.after ?? e.fen, yours && !result)

  function undo() {
    // Назад к своему предыдущему ходу: снимаем ответ соперника и свой ход.
    let n = trail.length - 1
    while (n > 0 && trail[n].color !== e.side) n--
    if (n < 0 || trail[n]?.color !== e.side) return
    setScore(null)
    setGame((g) => goToTrail(g, trail.slice(0, n)))
  }

  const canUndo = trail.some((m) => m.color === e.side) && (yours || result !== null)
  const [head, note] = result
    ? [result.ok ? t('Получилось') : t('Не получилось'), result.text]
    : error
      ? [t('Соперник не отвечает'), t('Не удалось загрузить движок. Проверьте соединение и повторите.')]
      : yours
        ? [GOALS[e.goal], e.side === 'w' ? t('Вы играете белыми.') : t('Вы играете чёрными.')]
        : [t('Соперник думает'), '']

  return (
    <Workspace
      game={game}
      title={t(e.name)}
      back={{ href: '#/endgame', name: t('Эндшпиль') }}
      side={e.side}
      active={yours && !result}
      fan={!result && yours}
      mark={rating.mark}
      qualityOf={rating.qualityOf}
      onMove={(m) => {
        setScore(null)
        setGame((g) => playTrail(g, [...trail, m]))
      }}
      controls={
        <>
          <button className="btn" disabled={!canUndo} onClick={undo}>{t('Вернуть ход')}</button>
          <button className="btn" disabled={trail.length === 0} onClick={() => { setScore(null); setGame(newGame(e.fen)); setAttempt((a) => a + 1) }}>{t('Начать заново')}</button>
          {error && <button className="btn btn-main" onClick={() => setAttempt((a) => a + 1)}>{t('Повторить')}</button>}
          {result?.ok && next && <a className="btn btn-main" href={`#/endgame/${next.id}`}>{t('Следующее окончание')}</a>}
        </>
      }
    >
      <Verdict tone={result ? (result.ok ? 'good' : 'bad') : null}>
        <strong>{head}</strong>
        <p>{nb(note)}</p>
      </Verdict>
      {rating.note}
      <p className="muted">{nb(t(e.tip))}</p>
      <p className="meta"><a href={`#/endgame/${e.id}`}>{t('Открыть урок')}</a></p>
    </Workspace>
  )
}
