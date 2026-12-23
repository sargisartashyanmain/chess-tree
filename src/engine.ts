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

function search(fen: string, moves: string[], ms: number): Promise<EngineMove> {
  return new Promise((resolve, reject) => {
    worker ??= new Worker(`${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`)
    const w = worker
    let score = 0
    let pv: string[] = []
    const fail = () => {
      clearTimeout(timer)
      w.terminate()
      worker = null
      reject(new Error('Движок не отвечает'))
    }
    const timer = setTimeout(fail, 30_000)
    w.onerror = fail
    w.onmessage = ({ data }) => {
      const line = String(data)
      const s = /score (cp|mate) (-?\d+)/.exec(line)
      if (s) score = s[1] === 'cp' ? Number(s[2]) : s[2].startsWith('-') || s[2] === '0' ? -100_000 : 100_000
      const p = / pv (.+)$/.exec(line)
      if (p) {
        // На последней глубине движок иногда обрывает вариант: тогда оставляем прежний, более полный.
        const next = p[1].trim().split(' ')
        if (next[0] !== pv[0] || next.length >= Math.min(5, pv.length)) pv = next
      }
      const best = /^bestmove (\S+)/.exec(line)
      if (best) {
        clearTimeout(timer)
        resolve({ uci: best[1], score, pv: pv[0] === best[1] ? pv : [best[1]] })
      }
    }
    w.postMessage(`position fen ${fen}${moves.length ? ` moves ${moves.join(' ')}` : ''}`)
    w.postMessage(`go movetime ${ms}`)
  })
}

/** Запросы идут по очереди: движок считает одну позицию за раз. */
export function bestMove(fen: string, moves: string[], ms = 400): Promise<EngineMove> {
  const result = queue.then(() => search(fen, moves, ms))
  queue = result.catch(() => {})
  return result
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
