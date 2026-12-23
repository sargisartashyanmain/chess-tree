import { Chess, type Move } from 'chess.js'
import { t } from './i18n'
import type { Outcome, Side } from './state'

export interface Imported {
  id: string
  url?: string
  white: string
  black: string
  side: Side
  result: Outcome
  date: string
  pgn: string
}
export type Site = 'lichess' | 'chesscom'
const COUNT = 20

/** Ошибка, которую можно показать человеку. */
export class LoadError extends Error {}

async function get(url: string, headers?: HeadersInit) {
  let res: Response
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) })
  } catch {
    throw new LoadError(t('Сайт с партиями не ответил. Проверьте интернет и попробуйте ещё раз.'))
  }
  if (res.status === 404) throw new LoadError(t('Игрока с таким ником нет. Проверьте, тот ли сайт выбран.'))
  if (res.status === 429) throw new LoadError(t('Слишком много запросов подряд. Подождите минуту.'))
  if (!res.ok) throw new LoadError(t('Сайт с партиями ответил ошибкой {code}. Попробуйте позже.', { code: res.status }))
  return res
}

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

interface LichessPlayer { user?: { name: string }; aiLevel?: number }
interface LichessGame { id: string; variant: string; createdAt: number; winner?: 'white' | 'black'; players: Record<'white' | 'black', LichessPlayer>; moves?: string }

export function fromLichess(text: string, name: string): Imported[] {
  const who = (p: LichessPlayer) => p.user?.name ?? (p.aiLevel ? `Stockfish ${p.aiLevel}` : t('Аноним'))
  return text.split('\n').filter((l) => l.trim()).flatMap((l) => {
    const g = JSON.parse(l) as LichessGame
    if (g.variant !== 'standard' || !g.moves) return []
    const side: Side = g.players.white.user?.name.toLowerCase() === name.toLowerCase() ? 'w' : 'b'
    return [{
      id: g.id, url: `https://lichess.org/${g.id}`, white: who(g.players.white), black: who(g.players.black), side,
      result: !g.winner ? 'draw' : (g.winner === 'white') === (side === 'w') ? 'win' : 'loss',
      date: isoDay(g.createdAt), pgn: g.moves,
    } satisfies Imported]
  })
}

interface ChesscomPlayer { username: string; result: string }
interface ChesscomGame { url: string; rules: string; end_time: number; pgn?: string; white: ChesscomPlayer; black: ChesscomPlayer }

export function fromChesscom(games: ChesscomGame[], name: string): Imported[] {
  return games.filter((g) => g.rules === 'chess' && g.pgn).map((g): Imported => {
    const side: Side = g.white.username.toLowerCase() === name.toLowerCase() ? 'w' : 'b'
    const [mine, other] = side === 'w' ? [g.white, g.black] : [g.black, g.white]
    return {
      id: g.url, url: g.url, white: g.white.username, black: g.black.username, side,
      result: mine.result === 'win' ? 'win' : other.result === 'win' ? 'loss' : 'draw',
      date: isoDay(g.end_time * 1000), pgn: g.pgn!,
    }
  }).reverse()
}

/** Последние партии игрока. Ник отправляется только на выбранный сайт. */
export async function loadGames(site: Site, name: string): Promise<Imported[]> {
  const user = encodeURIComponent(name)
  if (site === 'lichess') {
    const res = await get(`https://lichess.org/api/games/user/${user}?max=${COUNT}&moves=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence`, { Accept: 'application/x-ndjson' })
    return fromLichess(await res.text(), name)
  }
  const { archives } = (await (await get(`https://api.chess.com/pub/player/${user.toLowerCase()}/games/archives`)).json()) as { archives: string[] }
  const list: Imported[] = []
  // Партии лежат по месяцам: берём последние, пока не наберётся нужное число.
  for (const url of archives.slice(-6).reverse()) {
    const { games } = (await (await get(url)).json()) as { games: ChesscomGame[] }
    list.push(...fromChesscom(games, name))
    if (list.length >= COUNT) break
  }
  return list.slice(0, COUNT)
}

/** Ходы партии: из PGN или просто из записи «e4 e5 Nf3». null — запись не читается или ходов нет. */
export function movesOf(pgn: string): Move[] | null {
  try {
    const chess = new Chess()
    chess.loadPgn(pgn)
    const moves = chess.history({ verbose: true })
    return moves.length ? moves : null
  } catch {
    return null
  }
}

export function fromPgn(pgn: string, side: Side): Imported | null {
  if (!movesOf(pgn)) return null
  const tag = (name: string) => new RegExp(`\\[${name} "([^"]*)"\\]`).exec(pgn)?.[1]
  const result = tag('Result') ?? /(1-0|0-1|1\/2-1\/2)\s*$/.exec(pgn)?.[1]
  return {
    id: 'pgn', white: tag('White') || t('Белые'), black: tag('Black') || t('Чёрные'), side,
    result: result === '1-0' ? (side === 'w' ? 'win' : 'loss') : result === '0-1' ? (side === 'b' ? 'win' : 'loss') : 'draw',
    date: '', pgn,
  }
}
