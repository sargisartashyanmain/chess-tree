import type { Move } from 'chess.js'
import type { Chapter } from './lessons'

/** Отрезок карты: несколько ходов подряд без развилок. */
export interface MapNode {
  id: string
  /** Все ходы от начала до конца отрезка. */
  trail: Move[]
  /** Ходы самого отрезка. */
  moves: Move[]
  /** Варианты, которые проходят через отрезок. */
  through: Chapter[]
  /** Вариант, который здесь заканчивается. */
  leaf?: Chapter
  parent: MapNode | null
  x: number
  y: number
  w: number
}

export const NODE_H = 40
export const LEAF_H = 54
const ROW = 64
const GAP_X = 56
const LEAF_W = 340
const PAD = 24
/** Дальше развилки в узле варианта показываем только первые ходы: остальное в уроке. */
const LEAF_MOVES = 3

const segmentWidth = (n: number) => 28 + n * 52

/** Дерево всех вариантов слева направо: общие ходы слиты, развилки раскрыты. */
export function openingMap(chapters: Chapter[]) {
  const nodes: MapNode[] = []
  let row = 0

  function build(list: Chapter[], from: number, parent: MapNode | null, x: number): MapNode {
    let to = from
    if (list.length > 1) while (list.every((c) => c.moves[to] && c.moves[to].lan === list[0].moves[to]?.lan)) to++
    else to = Math.min(from + LEAF_MOVES, list[0].moves.length)
    const [first] = list
    const leaf = list.length === 1 ? first : undefined
    const moves = first.moves.slice(from, to)
    const node: MapNode = { id: `${from}:${first.id}:${list.length}`, trail: first.moves.slice(0, to), moves, through: list, leaf, parent, x, y: 0, w: leaf ? LEAF_W : segmentWidth(moves.length) }
    nodes.push(node)
    if (leaf) {
      node.y = PAD + LEAF_H / 2 + row++ * ROW
      return node
    }
    const groups = new Map<string, Chapter[]>()
    for (const c of list) {
      const key = c.moves[to]?.lan ?? `end:${c.id}`
      groups.set(key, [...(groups.get(key) ?? []), c])
    }
    const children = [...groups.values()].map((g) => build(g, to, node, x + node.w + GAP_X))
    node.y = (children[0].y + children.at(-1)!.y) / 2
    return node
  }

  build(chapters, 0, null, PAD)
  return { nodes, width: Math.max(...nodes.map((n) => n.x + n.w)) + PAD, height: row * ROW + PAD * 2 - (ROW - LEAF_H) }
}
