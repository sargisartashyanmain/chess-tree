import { Chess, type Move } from 'chess.js'
import { START, ancestors, type Game } from './game'

const ORDER = 'kqrbnp'
const cache = new Map<string, Move[]>()

export function movesFor(fen: string): Move[] {
  let moves = cache.get(fen)
  if (!moves) {
    moves = new Chess(fen).moves({ verbose: true })
    if (cache.size > 5000) cache.clear()
    cache.set(fen, moves)
  }
  return moves
}

/** Ключ узла — путь от начала партии: сыгранный ход остаётся тем же узлом дерева. */
export const pathKey = (path: string, move: Move) => `${path}/${move.lan}`

/** Ходы по фигурам: сначала король и ферзь, в конце пешки одной группой. */
export function groupByPiece(moves: Move[]): Move[][] {
  const groups = new Map<string, Move[]>()
  for (const m of moves) {
    const id = m.piece === 'p' ? 'p' : m.from
    groups.set(id, [...(groups.get(id) ?? []), m])
  }
  return [...groups.values()].sort(([a], [b]) => ORDER.indexOf(b.piece) - ORDER.indexOf(a.piece) || a.from.localeCompare(b.from))
}

export interface TrunkMove {
  key: string
  move: Move
  trail: Move[]
  /** path — уже сыграно, current — на доске, ahead — продолжение. */
  kind: 'path' | 'current' | 'ahead'
  /** Ключи других ходов, сыгранных из той же позиции. */
  others: string[]
}

/** Ствол дерева: ходы до текущей позиции и продолжение, по которому шли последним. */
export function trunk(game: Game): TrunkMove[] {
  const path = ancestors(game, game.current)
  const keys = [...path]
  for (let k = game.nodes[game.current].next; k; k = game.nodes[k].next) keys.push(k)
  return keys
    .filter((k) => k !== START)
    .map((key) => {
      const { trail, parent } = game.nodes[key]
      return {
        key,
        trail,
        move: trail.at(-1)!,
        kind: key === game.current ? 'current' : path.includes(key) ? 'path' : 'ahead',
        others: game.nodes[parent!].children.filter((c) => c !== key),
      }
    })
}

/** Продолжение ветки, начиная с узла: по нему видно, куда она ведёт. */
export function follow(game: Game, key: string, limit: number): Move[] {
  const moves: Move[] = []
  for (let k: string | null = key; k && moves.length < limit; k = game.nodes[k].next) moves.push(game.nodes[k].trail.at(-1)!)
  return moves
}

/** «12.» для белых и «12…» для чёрных. */
export const moveNumber = (move: Move) => `${move.before.split(' ')[5]}${move.color === 'w' ? '.' : '…'}`
