import { useEffect, useState } from 'react'
import { Chess, type Move } from 'chess.js'
import Badge from './Badge'
import { San } from './San'
import { describe } from './describe'
import { judgeMove, type MoveVerdict } from './judgeMove'
import { QUALITY } from './quality'
import { nb } from './text'
import { t } from './i18n'

const MATE = 100_000

function balance(score: number) {
  if (score >= MATE) return t('У вас форсированный мат')
  if (score <= -MATE) return t('У соперника форсированный мат')
  const size = Math.abs(score)
  if (size < 50) return t('Позиция примерно равна')
  if (score > 0) return size < 130 ? t('У вас немного лучше') : size < 300 ? t('У вас заметно лучше') : t('У вас решающий перевес')
  return size < 130 ? t('У соперника немного лучше') : size < 300 ? t('У соперника заметно лучше') : t('У соперника решающий перевес')
}

/** Разбор хода, которого нет в уроке: насколько он хорош и что на него отвечать. */
export default function Analysis({ move, side, onReply }: { move: Move; side: 'w' | 'b'; onReply: (move: Move) => void }) {
  const [result, setResult] = useState<MoveVerdict | 'over' | 'error' | null>(null)
  const mine = move.color === side

  useEffect(() => {
    let live = true
    setResult(null)
    if (new Chess(move.after).isGameOver()) return setResult('over')
    judgeMove(move)
      .then((r) => live && setResult(r))
      .catch(() => live && setResult('error'))
    return () => {
      live = false
    }
  }, [move.after, move.lan])

  if (result === null) return <p className="muted">{t('Этого хода нет в уроке. Движок разбирает его…')}</p>
  if (result === 'error') return <p>{t('Движок не ответил. Вернитесь к уроку и сделайте ход ещё раз.')}</p>
  if (result === 'over') return <p>{new Chess(move.after).isCheckmate() ? t('Мат. Партия окончена.') : t('Ничья. Партия окончена.')}</p>

  const { quality, reply, better } = result
  const score = mine ? result.score : -result.score
  return (
    <div className="analysis">
      <p className="move-note-head"><Badge quality={quality} silent /><b>{QUALITY[quality].name}</b>{!mine && <span>{t('ход соперника')}</span>}</p>
      <p>{nb(`${QUALITY[quality].about} ${balance(score)}.`)}</p>
      {mine && better && <p>{t('Сильнее было')} <b><San move={better} /></b>. {nb(describe(better))}</p>}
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
