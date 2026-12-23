import { useEffect, useMemo, useState } from 'react'
import { Chess, type Move } from 'chess.js'
import Board from '../Board'
import MoveTree from '../MoveTree'
import { Icon } from '../Icon'
import Screen from '../Screen'
import { boardKey } from '../drawing'
import { START, goToTrail, newGame, playTrail } from '../game'
import { t } from '../i18n'

function describe(game: Chess): [string, string] {
  const white = game.turn() === 'w'
  if (game.isCheckmate()) return [t('Мат'), white ? t('Победили чёрные') : t('Победили белые')]
  if (game.isStalemate()) return [t('Пат'), t('Ничья: ходов нет')]
  const title = `${white ? t('Ход белых') : t('Ход чёрных')}${game.isCheck() ? `, ${t('шах')}` : ''}`
  let note = t('Ходите на доске или нажимайте на ходы в дереве.')
  if (game.isInsufficientMaterial()) note = t('Ничья: мата не поставить.')
  else if (game.isThreefoldRepetition()) note = t('Позиция повторилась трижды: можно требовать ничью.')
  else if (game.isDrawByFiftyMoves()) note = t('50 ходов без взятий и ходов пешек: можно требовать ничью.')
  return [title, note]
}

export default function FreeBoard() {
  const [game, setGame] = useState(() => newGame())
  const [selected, setSelected] = useState<string | null>(null)
  const [hoverTrail, setHoverTrail] = useState<Move[] | null>(null)
  const [flipped, setFlipped] = useState(false)

  const { trail, parent, next } = game.nodes[game.current]
  // Партию проигрываем целиком: повторение позиции видно только по истории.
  const chess = useMemo(() => {
    const chess = new Chess()
    for (const m of trail) chess.move(m.san)
    return chess
  }, [trail])
  const fen = chess.fen()
  const [title, note] = describe(chess)

  const play = (target: Move[]) => {
    setGame(playTrail(game, target))
    setHoverTrail(null)
  }
  const goTo = (key: string | null) => key !== null && setGame(goToTrail(game, game.nodes[key].trail))

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowLeft') goTo(parent)
      else if (e.key === 'ArrowRight') goTo(next)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [game])

  // Стрелки имеют смысл только для ходов, растущих из позиции на доске.
  const ahead = hoverTrail && trail.every((m, i) => hoverTrail[i]?.lan === m.lan) ? hoverTrail.slice(trail.length) : []

  return (
    <Screen
      title={t('Свободная доска')}
      back={{ href: '#/', name: t('Главная') }}
      board={
        <Board
          fen={fen}
          lastMove={trail.at(-1)}
          flipped={flipped}
          selected={selected}
          onSelect={setSelected}
          onMove={(m) => play([...trail, m])}
          arrows={ahead}
        />
      }
      drawId={boardKey(fen)}
      controls={
        <>
          <button className="btn" disabled={parent === null} onClick={() => goTo(parent)}><Icon name="back" />{t('Назад')}</button>
          <button className="btn" disabled={next === null} onClick={() => goTo(next)}>{t('Вперёд')}<Icon name="next" /></button>
          <button className="btn btn-icon" aria-label={t('Перевернуть доску')} title={t('Перевернуть доску')} onClick={() => setFlipped((f) => !f)}><Icon name="flip" /></button>
          <button className="btn" disabled={game.nodes[START].children.length === 0} onClick={() => setGame(newGame())}>{t('Новая партия')}</button>
        </>
      }
      side={<MoveTree game={game} fan selected={selected} onPlay={play} onHover={setHoverTrail} />}
    >
      <div className="verdict" aria-live="polite">
        <strong>{title}</strong>
        <p>{note}</p>
      </div>
    </Screen>
  )
}
