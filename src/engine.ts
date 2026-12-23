import { choose, type Candidate, type Level } from './levels'

/** Stockfish в отдельном потоке. Загружается при первом обращении. */
let worker: Worker | null = null
let queue: Promise<unknown> = Promise.resolve()

export interface EngineMove {
  uci: string
  /** Оценка в сотых пешки со стороны того, кто ходит. Мат — ±100000. */
  score: number
  /** Лучшее продолжение, начиная с uci. */
  pv: string[]
}

interface Limits { ms?: number; depth?: number; lines?: number }
let lines = 1

function search(fen: string, moves: string[], limits: Limits): Promise<EngineMove & { list: Candidate[] }> {
  return new Promise((resolve, reject) => {
    worker ??= new Worker(`${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`)
    const w = worker
    let score = 0
    let pv: string[] = []
    /** Лучшие ходы по номерам: их просят только для слабых соперников. */
    const list: Candidate[] = []
    const fail = () => {
      clearTimeout(timer)
      w.terminate()
      worker = null
      lines = 1
      reject(new Error('Движок не отвечает'))
    }
    const timer = setTimeout(fail, 30_000)
    w.onerror = fail
    w.onmessage = ({ data }) => {
      const line = String(data)
      const s = /score (cp|mate) (-?\d+)/.exec(line)
      const no = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1)
      const value = s && (s[1] === 'cp' ? Number(s[2]) : s[2].startsWith('-') || s[2] === '0' ? -100_000 : 100_000)
      const p = / pv (.+)$/.exec(line)
      if (p && value !== null) list[no - 1] = { uci: p[1].trim().split(' ')[0], score: value }
      if (value !== null && no === 1) score = value
      if (p && no === 1) {
        // На последней глубине движок иногда обрывает вариант: тогда оставляем прежний, более полный.
        const next = p[1].trim().split(' ')
        if (next[0] !== pv[0] || next.length >= Math.min(5, pv.length)) pv = next
      }
      const best = /^bestmove (\S+)/.exec(line)
      if (best) {
        clearTimeout(timer)
        resolve({ uci: best[1], score, pv: pv[0] === best[1] ? pv : [best[1]], list: list.filter(Boolean) })
      }
    }
    const want = limits.lines ?? 1
    if (want !== lines) w.postMessage(`setoption name MultiPV value ${(lines = want)}`)
    w.postMessage(`position fen ${fen}${moves.length ? ` moves ${moves.join(' ')}` : ''}`)
    w.postMessage(limits.depth ? `go depth ${limits.depth}` : `go movetime ${limits.ms}`)
  })
}

/** Запросы идут по очереди: движок считает одну позицию за раз. */
function enqueue(fen: string, moves: string[], limits: Limits) {
  const result = queue.then(() => search(fen, moves, limits))
  queue = result.catch(() => {})
  return result
}
export const bestMove = (fen: string, moves: string[], ms = 400): Promise<EngineMove> => enqueue(fen, moves, { ms })

/** Ход соперника выбранного уровня. */
export async function levelMove(fen: string, moves: string[], level: Level): Promise<string> {
  const found = await enqueue(fen, moves, { depth: level.depth, lines: level.lines })
  return found.list.length ? choose(found.list, level.noise) : found.uci
}

export type Evaluation = Pick<EngineMove, 'score' | 'pv'>
const known = new Map<string, Promise<Evaluation>>()

/** Оценка позиции. Повторный запрос берётся из памяти. */
export function evaluate(fen: string): Promise<Evaluation> {
  let result = known.get(fen)
  if (!result) {
    result = bestMove(fen, [], 700)
    result.catch(() => known.delete(fen))
    known.set(fen, result)
  }
  return result
}
