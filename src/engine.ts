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

/** Один из нескольких ходов, посчитанных в позиции. */
export interface Line extends EngineMove {
  /** Через сколько ходов мат: плюс — ставит тот, кто ходит, минус — ему. */
  mate: number | null
}

interface Limits {
  ms?: number
  depth?: number
  lines?: number
  /** Все ходы на очередной глубине. Такой расчёт уступает место любому другому. */
  onDepth?: (found: Line[], depth: number) => void
  /** Нужен ли ещё такой расчёт к тому времени, когда до него дошла очередь. */
  needed?: () => boolean
  /** Забыть прошлые расчёты, иначе слабый соперник подсматривает в них и играет сильнее. */
  fresh?: boolean
}
let lines = 1
/** Идёт расчёт, который можно прервать. */
let soft = false
let stopped = false
/** Сколько срочных запросов ждут очереди. */
let waiting = 0
export function stopExploring() {
  if (!soft || stopped) return
  stopped = true
  worker?.postMessage('stop')
}

interface Found extends EngineMove { list: Candidate[]; stopped: boolean }

function search(fen: string, moves: string[], limits: Limits): Promise<Found> {
  return new Promise((resolve, reject) => {
    worker ??= new Worker(`${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`)
    const w = worker
    let score = 0
    let pv: string[] = []
    /** Лучшие ходы по номерам: их просят только для слабых соперников. */
    const list: Candidate[] = []
    let layer: Line[] = []
    soft = Boolean(limits.onDepth)
    stopped = false
    const fail = () => {
      clearTimeout(timer)
      w.terminate()
      worker = null
      lines = 1
      soft = false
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
      if (limits.onDepth && s && p && value !== null && !/bound/.test(line)) {
        if (no === 1) layer = []
        const moves = p[1].trim().split(' ')
        if (layer.length === no - 1) layer.push({ uci: moves[0], score: value, pv: moves, mate: s[1] === 'mate' ? Number(s[2]) : null })
        if (layer.length === limits.lines) limits.onDepth(layer, Number(/ depth (\d+)/.exec(line)?.[1] ?? 0))
      }
      const best = /^bestmove (\S+)/.exec(line)
      if (best) {
        clearTimeout(timer)
        soft = false
        resolve({ uci: best[1], score, pv: pv[0] === best[1] ? pv : [best[1]], list: list.filter(Boolean), stopped })
      }
    }
    const want = limits.lines ?? 1
    if (want !== lines) w.postMessage(`setoption name MultiPV value ${(lines = want)}`)
    if (limits.fresh) w.postMessage('ucinewgame')
    w.postMessage(`position fen ${fen}${moves.length ? ` moves ${moves.join(' ')}` : ''}`)
    w.postMessage(limits.depth ? `go depth ${limits.depth}${limits.ms ? ` movetime ${limits.ms}` : ''}` : `go movetime ${limits.ms}`)
  })
}

/** Запросы идут по очереди: движок считает одну позицию за раз. */
function enqueue(fen: string, moves: string[], limits: Limits) {
  const urgent = !limits.onDepth
  if (urgent) {
    waiting++
    stopExploring()
  }
  const result = queue.then((): Promise<Found> | Found => {
    if (urgent) waiting--
    else if (waiting || !limits.needed?.()) return { uci: '', score: 0, pv: [], list: [], stopped: true }
    return search(fen, moves, limits)
  })
  queue = result.catch(() => {})
  return result
}
export const bestMove = (fen: string, moves: string[], ms = 400): Promise<EngineMove> => enqueue(fen, moves, { ms })

/** Несколько лучших ходов позиции. */
export const topMoves = async (fen: string, count: number, ms: number): Promise<Candidate[]> => {
  const { list, uci, score } = await enqueue(fen, [], { ms, lines: count })
  return list.length ? list : [{ uci, score }]
}

/** Считает все ходы позиции, уточняя их с глубиной. false — расчёт прервали. */
export async function explore(fen: string, count: number, needed: () => boolean, onDepth: (found: Line[], depth: number) => void): Promise<boolean> {
  const { stopped } = await enqueue(fen, [], { depth: 14, ms: 2200, lines: count, onDepth, needed })
  return !stopped
}

/** Ход соперника выбранного уровня. */
export async function levelMove(fen: string, moves: string[], level: Level, taste = (list: Candidate[]) => list): Promise<string> {
  const found = await enqueue(fen, moves, { depth: level.depth, lines: level.lines, fresh: true })
  return found.list.length ? choose(taste(found.list), level.noise) : found.uci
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
