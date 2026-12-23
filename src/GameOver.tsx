import { useEffect, useRef, useState, type ReactNode } from 'react'
import Coach from './Coach'
import Confetti from './Confetti'
import Medal from './Medal'
import { Icon } from './Icon'
import { afterGame } from './coach'
import { t } from './i18n'
import { lively } from './look'
import type { Outcome } from './state'
import { nb } from './text'

interface Props {
  result: Outcome
  /** Чем кончилась партия: мат, время, сдача. */
  text: string
  moves: number
  /** null — разбирать нечего. */
  onReview: (() => void) | null
  /** Реванш и новая партия. */
  children: ReactNode
  facts?: ReactNode
}

/** Окно после партии: итог, слово тренера и кнопка разбора. До нажатия движок ничего не считает. */
export default function GameOver({ result, text, moves, onReview, children, facts }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  // Сначала даём увидеть последний ход на доске.
  useEffect(() => {
    const timer = setTimeout(() => setOpen(true), 900)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])
  if (!open) return null
  const close = () => setOpen(false)
  return (
    <dialog ref={dialog} className={`game-over is-${result}`} aria-labelledby="game-over-title" onClose={close} onClick={(e) => e.target === dialog.current && close()}>
      {result === 'win' && lively() && <Confetti />}
      <button className="btn-close" aria-label={t('Закрыть')} onClick={close}><Icon name="close" /></button>
      <h2 id="game-over-title">{result === 'win' && <Medal icon="cup" tier="gold" got />}{result === 'win' ? t('Победа!') : result === 'draw' ? t('Ничья') : t('Поражение')}</h2>
      <p className="muted">{nb(text)}</p>
      <Coach mood={result === 'win' ? 'happy' : 'calm'}><p>{nb(afterGame(result, moves))}</p></Coach>
      {facts && <div className="game-over-facts">{facts}</div>}
      {onReview && <button className="btn btn-main btn-big" autoFocus onClick={onReview}><Icon name="search" />{t('Разобрать партию')}</button>}
      <div className="game-over-more">{children}</div>
    </dialog>
  )
}
