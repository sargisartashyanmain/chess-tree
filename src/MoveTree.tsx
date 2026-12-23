import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Move } from 'chess.js'
import Badge from './Badge'
import { START, type Game } from './game'
import { PieceIcon, San, moveName, pieceName } from './San'
import { QUALITY, type Quality } from './quality'
import { plural } from './text'
import { follow, groupByPiece, moveNumber, movesFor, pathKey, trunk, type TrunkMove } from './tree'
import { t } from './i18n'

interface Props {
  game: Game
  /** Показывать все возможные ходы из текущей позиции. */
  fan?: boolean
  /** Можно ли ходить, нажимая на возможные ходы. */
  active?: boolean
  /** Можно ли переходить по сыгранным ходам. */
  browse?: boolean
  selected?: string | null
  /** Ходы, которые уже попробовали и ошиблись. */
  wrong?: ReadonlySet<string>
  /** Качество хода, если оно уже известно. */
  qualityOf?: (move: Move) => Quality | undefined
  /** Название ветки, которая начинается этим ходом. */
  label?: (trail: Move[]) => string
  /** Заголовок над развилкой в текущей позиции. */
  forkTitle?: string
  rootLabel?: string
  onPlay: (trail: Move[]) => void
  onHover?: (trail: Move[] | null) => void
}

/** Дерево растёт только вниз: ствол — партия, от него отходят подписанные ветки. */
export default function MoveTree({ game, fan = false, active = true, browse = true, selected, wrong, qualityOf, label, forkTitle, rootLabel = t('Начало'), onPlay, onHover }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const rows = trunk(game)
  const here = game.nodes[game.current]
  const hover = (trail: Move[] | null) => onHover?.(trail)

  // Прокручиваем только саму панель, чтобы страница на телефоне не прыгала.
  useEffect(() => {
    const el = box.current
    const row = el?.querySelector<HTMLElement>('[aria-current]')
    if (el && row) el.scrollTo({ top: row.offsetTop - 90, behavior: 'smooth' })
  }, [game.current])

  function toggle(key: string) {
    setOpened((prev) => {
      const next = new Set(prev)
      if (!next.delete(key)) next.add(key)
      return next
    })
  }

  const step = (r: TrunkMove) => (
    <span className="cell">
      <button
        className={`move is-${r.kind}`}
        disabled={!browse}
        aria-current={r.kind === 'current' ? 'step' : undefined}
        aria-label={t('Перейти: {move}', { move: moveName(r.move) })}
        onClick={() => onPlay(r.trail)}
      >
        <San move={r.move} />
        {qualityOf?.(r.move) && <Badge quality={qualityOf(r.move)!} />}
      </button>
      {r.others.length > 0 && game.nodes[r.key].parent !== game.current && (
        <button
          className="more"
          aria-expanded={opened.has(r.key)}
          aria-label={t('Другие ходы вместо этого: {n}', { n: r.others.length })}
          title={t('Другие ходы в этой позиции')}
          onClick={() => toggle(r.key)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1v14M4 5c0 4 8 1 8 6v1M9 10l3 3 3-3" /></svg>
          {r.others.length}
        </button>
      )}
    </span>
  )

  const branch = (key: string, main = false) => {
    const { trail } = game.nodes[key]
    const [first, ...rest] = follow(game, key, 5)
    return (
      <li key={key}>
        <button className={`branch${main ? ' is-main' : ''}`} disabled={!browse} onClick={() => onPlay(trail)} onMouseEnter={() => hover(trail)} onMouseLeave={() => hover(null)}>
          <b><San move={first} /></b>
          <span>{label ? label(trail) : rest.map((m, i) => <Fragment key={i}><San move={m} />{' '}</Fragment>)}</span>
        </button>
      </li>
    )
  }

  function options(): ReactNode {
    const legal = movesFor(here.trail.at(-1)?.after ?? game.fen)
    if (!fan || legal.length === 0) return null
    return (
      <div className="fork fan" onMouseLeave={() => hover(null)}>
        <h3>{legal.length} {plural(legal.length, 'возможный ход', 'возможных хода', 'возможных ходов')}</h3>
        {groupByPiece(legal).map((group) => {
          const { from, piece } = group[0]
          const dim = selected && !group.some((m) => m.from === selected)
          return (
            <div key={from} className={`fan-row${dim ? ' is-dim' : ''}`}>
              <span className="fan-piece"><PieceIcon piece={piece} /><span className="sr-only">{pieceName(piece)}</span>{piece === 'p' ? '' : from}</span>
              <span className="fan-moves">
                {group.map((m) => {
                  const key = pathKey(game.current, m)
                  const trail = [...here.trail, m]
                  const quality = qualityOf?.(m)
                  return (
                    <button
                      key={m.lan}
                      className={`chip${game.nodes[key] ? ' is-played' : ''}${wrong?.has(key) ? ' is-wrong' : ''}${selected && m.piece === 'p' && m.from !== selected ? ' is-dim' : ''}`}
                      disabled={!active}
                      aria-label={`${t('Сыграть: {move}', { move: moveName(m) })}${quality ? `. ${QUALITY[quality].name}` : ''}`}
                      title={quality && QUALITY[quality].name}
                      onClick={() => onPlay(trail)}
                      onMouseEnter={() => hover(trail)}
                      onFocus={() => hover(trail)}
                      onBlur={() => hover(null)}
                    >
                      {quality && <Badge quality={quality} silent />}
                      <San move={m} short />
                    </button>
                  )
                })}
              </span>
            </div>
          )
        })}
      </div>
    )
  }

  const forks = here.children.length > 1 && !fan && (
    <div className="fork">
      {forkTitle && <h3>{forkTitle}</h3>}
      <ul>{here.children.map((k) => branch(k, k === here.next))}</ul>
    </div>
  )
  const below = (r: TrunkMove) => (
    <>
      {opened.has(r.key) && r.others.length > 0 && game.nodes[r.key].parent !== game.current && (
        <div className="fork"><h3>{t('Вместо этого хода')}</h3><ul>{r.others.map((k) => branch(k))}</ul></div>
      )}
      {r.kind === 'current' && <>{options()}{forks}</>}
    </>
  )

  // Ходы стоят парами, как в бланке партии. Развилка разрывает пару.
  const lines: ReactNode[] = []
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i]
    const after = below(a)
    const splits = a.kind === 'current' ? fan || here.children.length > 1 : opened.has(a.key) && a.others.length > 0
    const b = a.move.color === 'w' && !splits ? rows[i + 1] : undefined
    lines.push(
      <li key={a.key}>
        <div className="pair">
          <span className="num">{moveNumber(a.move).replace('…', '.')}</span>
          {a.move.color === 'w' ? step(a) : <span className="cell gap">…</span>}
          {a.move.color === 'b' ? step(a) : b && step(b)}
        </div>
        {after}
        {b && below(b)}
      </li>,
    )
    if (b) i++
  }

  return (
    <div className="tree" ref={box} tabIndex={0} role="group" aria-label={t('Дерево ходов')}>
      <button className={`move root${game.current === START ? ' is-current' : ' is-path'}`} disabled={!browse} aria-current={game.current === START ? 'step' : undefined} onClick={() => onPlay([])}>
        {rootLabel}
      </button>
      {game.current === START && <>{options()}{forks}</>}
      <ol>{lines}</ol>
    </div>
  )
}
