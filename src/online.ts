import type { DataConnection, Peer as PeerType } from 'peerjs'
import { catchUp, cleanMatch, flag, other, play, rematch, ticking, turnOf, type Match, type Reason } from './match'
import type { Side } from './state'

/**
 * Партия по ссылке без своего сервера. Браузеры находят друг друга через бесплатный PeerJS,
 * а ходы идут напрямую. Главная копия партии у хозяина, гость при каждом подключении берёт её.
 */
export type Status =
  | 'opening' // подключаемся к PeerJS
  | 'waiting' // хозяин ждёт гостя
  | 'absent' // гость пришёл, а хозяина нет
  | 'dialing' // пробиваем прямое соединение
  | 'blocked' // прямое соединение не выходит
  | 'playing'
  | 'lost' // соединение оборвалось, восстанавливаем
  | 'left' // соперник вышел
  | 'busy' // в партии уже двое
  | 'offline' // PeerJS недоступен
  | 'unsupported'

type Asked = 'mine' | 'theirs' | null
/** Готовая фраза: по сети идёт только её номер, каждый видит её на своём языке. */
export interface Phrase { mine: boolean; no: number; at: number }
export const PHRASES = 8
export interface Snapshot { status: Status; match: Match | null; draw: Asked; again: Asked; said: Phrase | null }

const PREFIX = 'chess-tree-game-'
const HOST = 'chess-online'
const GUEST = 'chess-online-guest'
const PING = 3000
const SILENCE = 12_000
/** Партию хозяина предлагаем продолжить в течение этого времени. */
const KEEP = 2 * 3_600_000

const token = (length: number) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (n) => 'abcdefghijkmnpqrstuvwxyz23456789'[n % 32]).join('')
export const isCode = (x: string | undefined): x is string => /^[a-z0-9]{12}$/.test(x ?? '')
export const linkTo = (code: string) => `${location.origin}${location.pathname}#/friend/${code}`

function read(key: string): Record<string, unknown> | null {
  try {
    const x = JSON.parse(localStorage.getItem(key) ?? 'null')
    return typeof x === 'object' ? x : null
  } catch {
    return null
  }
}
function write(key: string, value: unknown) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value))
    else localStorage.removeItem(key)
  } catch {
    // Хранилище недоступно: партия живёт, пока открыта страница.
  }
}

export interface Seat { role: 'host' | 'guest'; code: string; key: string; match: Match | null }
export const hostSeat = (match: Match): Seat => ({ role: 'host', code: token(12), key: '', match })
export function savedHost(): Seat | null {
  const x = read(HOST)
  const match = cleanMatch(x?.match)
  return x && match && !match.result && isCode(String(x.code)) && Number(x.at) > Date.now() - KEEP ? { role: 'host', code: String(x.code), key: String(x.key ?? ''), match } : null
}
export const forgetHost = () => write(HOST, null)
/** По личному ключу хозяин узнаёт гостя после обрыва и не пускает посторонних. */
export function guestSeat(code: string): Seat & { known: boolean } {
  const x = read(GUEST)
  const known = x?.code === code && typeof x.key === 'string'
  return { role: 'guest', code, key: known ? String(x.key) : token(20), match: null, known }
}

export class Session {
  private snap: Snapshot
  private listeners = new Set<() => void>()
  private peer: PeerType | null = null
  private conn: DataConnection | null = null
  private closed = false
  private heard = 0
  private pinged = 0
  private saved = 0
  /** Когда пошло время текущего хода. null — часы стоят. */
  private since: number | null = null
  private beat = 0
  private retry = 0
  private dials = 0

  constructor(private seat: Seat) {
    this.snap = { status: 'opening', match: seat.match, draw: null, again: null, said: null }
    this.beat = window.setInterval(() => this.tick(), 250)
    void this.open()
  }

  get = () => this.snap
  subscribe = (f: () => void) => {
    this.listeners.add(f)
    return () => this.listeners.delete(f)
  }
  get code() { return this.seat.code }
  get side(): Side | null {
    const { match } = this.snap
    return match && (this.seat.role === 'host' ? match.hostSide : other(match.hostSide))
  }

  private set(next: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...next }
    if (this.seat.role === 'host' && next.match) this.save()
    this.listeners.forEach((f) => f())
  }
  private save() {
    const { match } = this.snap
    if (!match) return
    // Пишем и текущее время, иначе обновление страницы возвращало бы потраченное на ход.
    const turn = turnOf(match)
    write(HOST, { code: this.seat.code, key: this.seat.key, match: { ...match, left: { ...match.left, [turn]: this.remaining(turn) } }, at: Date.now() })
  }

  // ——— Соединение

  private async open() {
    clearTimeout(this.retry)
    let Peer: typeof PeerType
    try {
      const lib = await import('peerjs')
      if (!lib.util.supports.data) return this.set({ status: 'unsupported' })
      Peer = lib.Peer
    } catch {
      return this.later('offline', () => this.open())
    }
    if (this.closed) return
    this.peer?.destroy()
    const peer = this.seat.role === 'host' ? new Peer(PREFIX + this.seat.code) : new Peer()
    this.peer = peer
    peer.on('open', () => {
      if (this.conn) return
      if (this.seat.role === 'guest') this.dial()
      else this.set({ status: this.seat.key ? 'lost' : 'waiting' })
    })
    peer.on('connection', (conn) => {
      if (this.seat.role === 'host') this.greet(conn)
      else conn.close()
    })
    // Связь с PeerJS нужна и во время партии: через неё гость вернётся после обрыва.
    peer.on('disconnected', () => {
      if (this.closed || peer !== this.peer || peer.destroyed) return
      setTimeout(() => !this.closed && peer === this.peer && !peer.destroyed && peer.disconnected && peer.reconnect(), 3000)
    })
    peer.on('error', (e) => {
      if (this.closed || peer !== this.peer) return
      const type = String(e.type)
      if (type === 'browser-incompatible') this.set({ status: 'unsupported' })
      else if (type === 'peer-unavailable') this.later(this.snap.match ? 'lost' : 'absent', () => this.dial())
      // После обновления страницы PeerJS несколько секунд считает прежний адрес занятым.
      else if (type === 'unavailable-id') this.later(null, () => this.open())
      else if (type !== 'webrtc' && !this.conn) this.later('offline', () => this.open())
    })
  }

  private later(status: Status | null, next: () => void) {
    if (this.closed) return
    if (status) this.set({ status })
    clearTimeout(this.retry)
    this.retry = window.setTimeout(next, 4000)
  }

  private dial() {
    const { peer } = this
    if (this.closed || !peer || this.conn?.open) return
    if (peer.destroyed || peer.disconnected) return void this.open()
    if (this.snap.status !== 'blocked') this.set({ status: this.snap.match ? 'lost' : 'dialing' })
    const conn = peer.connect(PREFIX + this.seat.code, { reliable: true, serialization: 'json' })
    if (!conn) return this.later(null, () => this.open())
    this.dials++
    clearTimeout(this.retry)
    this.retry = window.setTimeout(() => {
      if (conn.open) return
      conn.close()
      if (!this.snap.match && this.dials >= 2) this.set({ status: 'blocked' })
      this.dial()
    }, 15_000)
    conn.on('open', () => {
      if (this.closed) return conn.close()
      clearTimeout(this.retry)
      this.adopt(conn)
      this.send({ t: 'hello', key: this.seat.key, match: this.snap.match })
    })
  }

  /** Хозяин впускает первого, кто пришёл по ссылке, а потом только его. */
  private greet(conn: DataConnection) {
    const late = setTimeout(() => conn.close(), 15_000)
    const hello = (x: unknown) => {
      const m = x as { t?: unknown; key?: unknown; match?: unknown } | null
      if (m?.t !== 'hello' || typeof m.key !== 'string' || m.key.length !== 20) return
      clearTimeout(late)
      conn.off('data', hello)
      if (this.closed) return conn.close()
      if (this.seat.key && this.seat.key !== m.key) {
        conn.send({ t: 'busy' })
        setTimeout(() => conn.close(), 1000)
        return
      }
      this.seat.key = m.key
      this.pause()
      this.conn?.close()
      this.adopt(conn)
      this.set({ match: catchUp(this.snap.match!, cleanMatch(m.match)) })
      this.sync()
    }
    conn.on('data', hello)
  }

  private adopt(conn: DataConnection) {
    this.conn = conn
    this.heard = Date.now()
    conn.on('data', (x) => conn === this.conn && this.receive(x))
    conn.on('close', () => conn === this.conn && this.drop())
    conn.on('error', () => conn === this.conn && this.drop())
  }

  private drop() {
    const { conn } = this
    this.pause()
    this.conn = null
    conn?.close()
    if (this.closed || this.snap.status === 'left' || this.snap.status === 'busy') return
    this.set({ status: 'lost', draw: null, again: null })
    if (this.seat.role === 'guest') this.later(null, () => this.dial())
  }

  private send(x: Record<string, unknown>) {
    if (this.conn?.open) this.conn.send(x)
  }
  /** Хозяин отправляет свою копию партии, и часы идут заново. */
  private sync() {
    this.send({ t: 'sync', match: this.snap.match })
    this.start()
  }
  private start() {
    this.since = this.snap.match && ticking(this.snap.match) ? Date.now() : null
    this.set({ status: 'playing', draw: null, again: null })
  }

  // ——— Часы

  remaining(side: Side): number {
    const { match } = this.snap
    if (!match) return 0
    const gone = this.since !== null && turnOf(match) === side ? Date.now() - this.since : 0
    return Math.max(0, match.left[side] - gone)
  }
  /** Без соединения время не идёт: считаем до последнего слова соперника. */
  private pause() {
    const { match } = this.snap
    if (match && this.since !== null) {
      const side = turnOf(match)
      this.set({ match: { ...match, left: { ...match.left, [side]: Math.max(1000, match.left[side] - Math.max(0, this.heard - this.since)) } } })
    }
    this.since = null
  }

  private tick() {
    const now = Date.now()
    if (!this.conn) return
    if (now - this.heard > SILENCE) return this.drop()
    if (now - this.pinged >= PING) {
      this.pinged = now
      this.send({ t: 'ping' })
    }
    if (this.seat.role === 'host' && this.since !== null && now - this.saved >= 1000) {
      this.saved = now
      this.save()
    }
    const { match } = this.snap
    if (!match || this.since === null || this.snap.status !== 'playing') return
    const turn = turnOf(match)
    const over = now - this.since - match.left[turn]
    // Своё время каждый считает сам. За соперника решаем, только если он молчит о просрочке.
    if (turn === this.side ? over >= 0 : over > 4000) {
      this.finish(flag(match, turn))
      this.send({ t: 'flag', side: turn })
    }
  }

  private finish(match: Match) {
    this.since = null
    this.set({ match, draw: null, again: null })
  }

  // ——— Действия

  private get live() {
    const { match, status } = this.snap
    return status === 'playing' && match && !match.result ? match : null
  }
  move(lan: string): boolean {
    const m = this.live
    if (!m || turnOf(m) !== this.side) return false
    const left = m.time ? this.remaining(this.side) + (this.since === null ? 0 : m.time.inc) : 0
    const next = play(m, lan, left)
    if (!next) return false
    this.send({ t: 'move', ply: m.moves.length, lan, left })
    this.moved(next)
    return true
  }
  private moved(next: Match) {
    this.since = ticking(next) ? Date.now() : null
    // Ход вместо ответа — отказ от ничьей.
    this.set({ match: next, draw: null, again: null })
  }
  private over(winner: Side | null, reason: Reason) {
    const m = this.live
    if (!m) return
    const turn = turnOf(m)
    this.finish({ ...m, left: { ...m.left, [turn]: this.remaining(turn) }, result: { winner, reason } })
  }
  resign() {
    if (!this.live) return
    this.send({ t: 'resign' })
    this.over(other(this.side!), 'resign')
  }
  /** Предложить ничью или согласиться на неё. */
  offerDraw() {
    if (!this.live) return
    if (this.snap.draw === 'theirs') {
      this.send({ t: 'agree' })
      this.over(null, 'agreed')
    } else if (!this.snap.draw) {
      this.send({ t: 'draw' })
      this.set({ draw: 'mine' })
    }
  }
  declineDraw() {
    this.send({ t: 'decline' })
    this.set({ draw: null })
  }
  say(no: number) {
    const { said, status } = this.snap
    if (status !== 'playing' || (said?.mine && Date.now() - said.at < 1500)) return
    this.send({ t: 'say', no })
    this.set({ said: { mine: true, no, at: Date.now() } })
  }
  playAgain() {
    if (this.snap.status !== 'playing' || !this.snap.match?.result || this.snap.again === 'mine') return
    this.send({ t: 'again' })
    if (this.snap.again === 'theirs' && this.seat.role === 'host') return this.nextRound()
    if (this.snap.again !== 'theirs') this.set({ again: 'mine' })
  }
  private nextRound() {
    this.set({ match: rematch(this.snap.match!) })
    this.sync()
  }

  private receive(x: unknown) {
    this.heard = Date.now()
    if (typeof x !== 'object' || x === null) return
    const m = x as Record<string, unknown>
    const { match } = this.snap
    const guest = this.seat.role === 'guest'
    if (m.t === 'busy' && guest) {
      this.set({ status: 'busy' })
      return this.conn?.close()
    }
    if (m.t === 'bye') {
      this.pause()
      this.set({ status: 'left', draw: null, again: null })
      if (guest) {
        write(GUEST, null)
        this.close(false)
      }
      return
    }
    if (m.t === 'sync' && guest) {
      const next = cleanMatch(m.match)
      if (!next) return
      write(GUEST, { code: this.seat.code, key: this.seat.key })
      this.set({ match: next })
      return this.start()
    }
    if (m.t === 'again' && match?.result) {
      if (this.snap.again === 'mine' && !guest) this.nextRound()
      else if (this.snap.again !== 'mine') this.set({ again: 'theirs' })
      return
    }
    if (m.t === 'say') {
      if (Number.isInteger(m.no) && Number(m.no) >= 0 && Number(m.no) < PHRASES) this.set({ said: { mine: false, no: Number(m.no), at: Date.now() } })
      return
    }
    // Гость разошёлся с хозяином и просит его копию.
    if (m.t === 'lost' && !guest) {
      this.pause()
      return this.sync()
    }
    const live = this.live
    if (!live) return
    const enemy = other(this.side!)
    if (m.t === 'move') {
      const own = this.remaining(enemy)
      const inc = live.time?.inc ?? 0
      // Время соперника берём из его сообщения, но больше возможного не верим.
      const most = live.left[enemy] + inc
      const left = typeof m.left === 'number' && m.left >= 0 ? Math.min(m.left, most) : own
      const next = m.ply === live.moves.length && turnOf(live) === enemy && typeof m.lan === 'string' ? play(live, m.lan, left) : null
      if (next) return this.moved(next)
      if (guest) this.send({ t: 'lost' })
      else {
        this.pause()
        this.sync()
      }
    } else if (m.t === 'resign') this.over(this.side, 'resign')
    else if (m.t === 'flag') {
      // Соперник признаёт свою просрочку или сообщает о моей.
      if (m.side === enemy) this.finish(flag(live, enemy))
      else if (this.remaining(this.side!) === 0) this.finish(flag(live, this.side!))
    } else if (m.t === 'draw') this.snap.draw === 'mine' ? (this.send({ t: 'agree' }), this.over(null, 'agreed')) : this.set({ draw: 'theirs' })
    else if (m.t === 'agree' && this.snap.draw === 'mine') this.over(null, 'agreed')
    else if (m.t === 'decline') this.set({ draw: null })
  }

  /** bye — человек вышел сам. При обновлении страницы не прощаемся, чтобы вернуться. */
  close(bye: boolean) {
    if (this.closed) return
    this.closed = true
    clearInterval(this.beat)
    clearTimeout(this.retry)
    if (bye) {
      this.send({ t: 'bye' })
      write(this.seat.role === 'host' ? HOST : GUEST, null)
    }
    // Даём прощанию уйти.
    const { peer } = this
    setTimeout(() => peer?.destroy(), bye ? 400 : 0)
  }
}
