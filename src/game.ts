import { DEFAULT_POSITION, type Move } from 'chess.js'
import { pathKey } from './tree'

export const START = ''

export interface PlayedNode {
  /** Все ходы от начала партии до этого узла. */
  trail: Move[]
  parent: string | null
  children: string[]
  /** Продолжение, по которому шли последним: туда ведёт «Вперёд». */
  next: string | null
}

/** Все сыгранные ходы, включая варианты, и текущая позиция. */
export interface Game {
  /** Начальная позиция. */
  fen: string
  nodes: Record<string, PlayedNode>
  current: string
}

export const newGame = (fen: string = DEFAULT_POSITION): Game => ({
  fen,
  nodes: { [START]: { trail: [], parent: null, children: [], next: null } },
  current: START,
})

/** Переходит к позиции после ходов trail, добавляя в дерево недостающие. */
export function playTrail(game: Game, trail: Move[]): Game {
  const nodes = { ...game.nodes }
  let key = START
  trail.forEach((move, i) => {
    const child = pathKey(key, move)
    const parent = nodes[key]
    nodes[key] = {
      ...parent,
      next: child,
      children: parent.children.includes(child) ? parent.children : [...parent.children, child],
    }
    nodes[child] ??= { trail: trail.slice(0, i + 1), parent: key, children: [], next: null }
    key = child
  })
  return { fen: game.fen, nodes, current: key }
}

/** Возвращается к позиции после ходов trail, ничего не добавляя. */
export function goToTrail(game: Game, trail: Move[]): Game {
  return { ...game, current: trail.reduce(pathKey, START) }
}

/** Ключи от начала партии до узла включительно. */
export function ancestors(game: Game, key: string): string[] {
  const keys: string[] = []
  for (let k: string | null = key; k !== null; k = game.nodes[k].parent) keys.unshift(k)
  return keys
}
