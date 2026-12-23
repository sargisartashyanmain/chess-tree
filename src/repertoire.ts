import { Chess, type Move } from 'chess.js'
import { newGame, playTrail, type Game } from './game'
import type { Repertoire } from './state'

export const pathOf = (trail: Move[]) => trail.map((m) => `/${m.lan}`).join('')
const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/'))

/** Ходы по пути. Если в пути есть невозможный ход, возвращает то, что до него. */
export function pathMoves(path: string): Move[] {
  const chess = new Chess()
  for (const lan of path.split('/').slice(1)) {
    try {
      chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] })
    } catch {
      break
    }
  }
  return chess.history({ verbose: true })
}

/** Концы вариантов. */
export function leaves(own: Repertoire): string[] {
  const parents = new Set(Object.keys(own).map(parentOf))
  return Object.keys(own).filter((p) => !parents.has(p))
}

export function toGame(own: Repertoire): Game {
  return leaves(own).reverse().reduce((g, path) => playTrail(g, pathMoves(path)), newGame())
}

/** Добавляет вариант. Уже записанные заметки не затирает. */
export function addLine(own: Repertoire, trail: Move[], notes: (string | undefined)[] = []): Repertoire {
  const out = { ...own }
  trail.forEach((_, i) => {
    const path = pathOf(trail.slice(0, i + 1))
    out[path] = out[path] || notes[i] || ''
  })
  return out
}

/** Удаляет ход и всё, что после него. */
export const removeLine = (own: Repertoire, path: string): Repertoire =>
  Object.fromEntries(Object.entries(own).filter(([p]) => p !== path && !p.startsWith(`${path}/`)))

/** Не больше стольких ходов в одном файле: дальше страница начинает тормозить. */
export const LIMIT = 4000

/** Читает PGN с вариантами в скобках и заметками. Партии в одном файле складываются в одно дерево. */
export function parsePgn(text: string): { moves: Repertoire; bad: string | null } {
  const moves: Repertoire = {}
  let bad: string | null = null
  // Каждая партия начинается с заголовков; начинать можно и сразу с ходов.
  const games = text.replace(/\r/g, '').split(/\n(?=\s*\[Event\s)/)
  for (const game of games) {
    if (/^\s*\[(FEN|Variant)\s+"(?!standard|chess"|rnbqkbnr\/pppppppp\/8\/8\/8\/8\/PPPPPPPP\/RNBQKBNR w)/im.test(game)) continue
    const body = game.replace(/^\s*\[\w+\s+"(?:[^"\\]|\\.)*"\]\s*$/gm, '')
    let chess = new Chess()
    let path = ''
    /** Позиция перед последним ходом: туда возвращается вариант в скобках. */
    let before: [string, string] = [chess.fen(), '']
    const stack: [Chess, string, [string, string]][] = []
    let skip = 0
    for (const [token] of body.matchAll(/\{[^}]*\}|;[^\n]*|\(|\)|[^\s(){};]+/g)) {
      if (skip) {
        // Внутри варианта с ошибкой пропускаем всё до его конца.
        if (token === '(') skip++
        else if (token === ')') skip--
        if (skip) continue
      }
      if (token === '(') {
        stack.push([chess, path, before])
        chess = new Chess(before[0])
        path = before[1]
      } else if (token === ')') {
        const top = stack.pop()
        if (!top) break
        ;[chess, path, before] = top
      } else if (token[0] === '{' || token[0] === ';') {
        // Метки программ вроде [%clk 0:05:00] заметками не считаем.
        const note = token.replace(/^[{;]|\}$/g, '').replace(/\[%[^\]]*\]/g, '').replace(/\s+/g, ' ').trim()
        if (path && note) moves[path] = moves[path] ? (moves[path].includes(note) ? moves[path] : `${moves[path]} ${note}`) : note
      } else {
        const san = token.replace(/^\d+\.+/, '').replace(/[!?]+$/, '')
        if (!san || /^\d+$/.test(san) || san[0] === '$' || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(token)) continue
        if (Object.keys(moves).length >= LIMIT) return { moves, bad }
        try {
          const old: [string, string] = [chess.fen(), path]
          const move = chess.move(san.replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O'))
          before = old
          path += `/${move.lan}`
          moves[path] ??= ''
        } catch {
          bad ??= token
          if (!stack.length) break
          skip = 1
        }
      }
    }
  }
  return { moves, bad }
}

/** Записывает дерево в PGN: главный вариант и остальные в скобках. */
export function toPgn(own: Repertoire, side: 'w' | 'b'): string {
  const game = toGame(own)
  const write = (key: string, fresh: boolean): string => {
    const node = game.nodes[key]
    const main = node.next
    if (!main) return ''
    const show = (child: string, number: boolean) => {
      const move = game.nodes[child].trail.at(-1)!
      const no = move.before.split(' ')[5]
      const note = own[pathOf(game.nodes[child].trail)]?.replace(/[{}]/g, '')
      return `${move.color === 'w' ? `${no}. ` : number ? `${no}... ` : ''}${move.san}${note ? ` {${note}}` : ''}`
    }
    const side = node.children.filter((c) => c !== main).map((c) => `(${show(c, true)}${write(c, noted(c))})`)
    return ` ${show(main, fresh)}${side.length ? ` ${side.join(' ')}` : ''}${write(main, side.length > 0 || noted(main))}`
  }
  const noted = (key: string) => !!own[pathOf(game.nodes[key].trail)]
  return `[Event "${side === 'w' ? 'White repertoire' : 'Black repertoire'}"]\n[Result "*"]\n\n${write('', true).trim()} *\n`
}
