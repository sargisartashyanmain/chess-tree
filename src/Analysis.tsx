import { useEffect, useState } from 'react'
import { Chess, type Move } from 'chess.js'
import { San } from './San'
import { describe } from './describe'
import { evaluate, type Evaluation } from './engine'
import { nb } from './text'
import { t } from './i18n'

const MATE = 100_000

interface Result {
  /** Сколько сотых пешки потерял ход. */
  loss: number
  /** Оценка со стороны ученика. */
  score: number
  reply: Move[]
  better: Move | null
}

function play(fen: string, uci: string[]): Move[] {
  const chess = new Chess(fen)
  return uci.map((m) => chess.move(m))
}

function balance(score: number) {
  if (score >= MATE) return t('У вас форсированный мат')
  if (score <= -MATE) return t('У соперника форсированный мат')
  const size = Math.abs(score)
  if (size < 50) return t('Позиция примерно равна')
  if (score > 0) return size < 130 ? t('У вас немного лучше') : size < 300 ? t('У вас заметно лучше') : t('У вас решающий перевес')
  return size < 130 ? t('У соперника немного лучше') : size < 300 ? t('У соперника заметно лучше') : t('У соперника решающий перевес')
}

const quality = (loss: number) => (loss < 40 ? t('Хороший ход') : loss < 100 ? t('Неточность') : loss < 250 ? t('Ошибка') : t('Грубая ошибка'))

/** Разбор хода, которого нет в уроке: насколько он хорош и что на него отвечать. */
export default function Analysis({ move, side, onReply }: { move: Move; side: 'w' | 'b'; onReply: (move: Move) => void }) {
  const [result, setResult] = useState<Result | 'over' | 'error' | null>(null)
  const mine = move.color === side

  useEffect(() => {
    let live = true
    setResult(null)
    if (new Chess(move.after).isGameOver()) return setResult('over')
    Promise.all([evaluate(move.before), evaluate(move.after)])
      .then(([before, after]: Evaluation[]) => {
        if (!live) return
        const best = before.pv[0]
        setResult({
          loss: best === move.lan ? 0 : Math.max(0, before.score + after.score),
          score: mine ? -after.score : after.score,
          reply: play(move.after, after.pv.slice(0, 3)),
          better: best && best !== move.lan ? play(move.before, [best])[0] : null,
        })
      })
      .catch(() => live && setResult('error'))
    return () => {
      live = false
    }
  }, [move.after, move.lan])

  if (result === null) return <p className="muted">{t('Этого хода нет в уроке. Движок разбирает его…')}</p>
  if (result === 'error') return <p>{t('Движок не ответил. Вернитесь к уроку и сделайте ход ещё раз.')}</p>
  if (result === 'over') return <p>{new Chess(move.after).isCheckmate() ? t('Мат. Партия окончена.') : t('Ничья. Партия окончена.')}</p>

  const { loss, score, reply, better } = result
  return (
    <div className="analysis">
      <p>
        <b className={loss < 40 ? 'up' : loss < 100 ? undefined : 'down'}>{quality(loss)}{mine ? '' : ` (${t('ход соперника')})`}.</b> {nb(balance(score))}.
      </p>
      {mine && loss >= 40 && better && <p>{t('Сильнее было')} <b><San move={better} /></b>. {nb(describe(better))}</p>}
      <h2>{mine ? t('Лучший ответ соперника') : t('Как играть дальше')}</h2>
      <ol>
        {reply.map((m, i) => (
          <li key={i}><b><San move={m} /></b> <span>{nb(describe(m))}</span></li>
        ))}
      </ol>
      <button className="btn btn-main" onClick={() => onReply(reply[0])}>{mine ? t('Показать ответ') : t('Сыграть этот ход')}</button>
    </div>
  )
}
