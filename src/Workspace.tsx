import { useState, type ReactNode } from 'react'
import type { Move } from 'chess.js'
import Board from './Board'
import MoveTree from './MoveTree'
import Screen from './Screen'
import { boardKey } from './drawing'
import type { Game } from './game'
import { t } from './i18n'
import type { Quality } from './quality'

interface Props {
  game: Game
  title: string
  back: { name: string; href?: string; onClick?: () => void }
  /** Кто внизу доски. */
  side: 'w' | 'b'
  /** Ход за человеком: можно двигать фигуры и нажимать на возможные ходы. */
  active: boolean
  fan: boolean
  onMove: (move: Move) => boolean | void
  arrow?: Move | null
  wrong?: ReadonlySet<string>
  /** Качество сыгранных ходов. */
  qualityOf?: (move: Move) => Quality | undefined
  /** Значок на доске. */
  mark?: { square: string; quality: Quality }
  /** Без карты полей: игра с живым соперником и проверка силы. */
  heat?: boolean
  controls: ReactNode
  children: ReactNode
}

/** Экран задачи или окончания: доска, задание и дерево сыгранных и возможных ходов. */
export default function Workspace({ game, title, back, side, active, fan, onMove, arrow, wrong, qualityOf, mark, heat, controls, children }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const [hover, setHover] = useState<Move[] | null>(null)
  const last = game.nodes[game.current].trail.at(-1)
  const arrows = arrow ? [arrow] : active && hover ? [hover.at(-1)!] : []

  return (
    <Screen
      title={title}
      heat={heat}
      back={back}
      board={
        <Board
          fen={last?.after ?? game.fen}
          lastMove={last}
          flipped={side === 'b'}
          active={active}
          selected={selected}
          onSelect={setSelected}
          onMove={onMove}
          arrows={arrows}
          mark={mark}
        />
      }
      drawId={boardKey(last?.after ?? game.fen)}
      controls={controls}
      side={
        <MoveTree
          game={game}
          fan={fan}
          active={active}
          browse={false}
          selected={selected}
          wrong={wrong}
          qualityOf={qualityOf}
          rootLabel={t('Позиция')}
          onPlay={(trail) => onMove(trail.at(-1)!)}
          onHover={setHover}
        />
      }
    >
      {children}
    </Screen>
  )
}
