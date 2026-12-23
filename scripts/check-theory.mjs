// Проверяет варианты теории: легальность, потери оценки у нашей стороны и у соперника, ходы без пояснений.
import { createRequire } from 'node:module'
import { Chess } from 'chess.js'
import { GAMBITS } from '../src/data/gambits.ts'
import { OPENINGS } from '../src/data/openings.ts'
import { THEORY } from '../src/data/theory.ts'
for (const o of OPENINGS) THEORY[o.id] = o.lines
let on = () => {}
const sf = createRequire(import.meta.url)('stockfish')('lite-single', (l) => on(l))
await new Promise((r) => setTimeout(r, 1500))
const cache = new Map()
const DEPTH = 15
// Оценка с точки зрения белых в пешках.
async function ev(fen) {
  if (cache.has(fen)) return cache.get(fen)
  const r = await new Promise((res) => {
    let v = 0
    on = (l) => {
      const m = /score (cp|mate) (-?\d+)/.exec(l)
      if (m) v = m[1] === 'cp' ? m[2] / 100 : m[2] > 0 ? 99 : -99
      const b = /^bestmove (\S+)/.exec(l)
      if (b) res({ v: fen.includes(' w ') ? v : -v, best: b[1] })
    }
    sf.processCommand('position fen ' + fen)
    sf.processCommand('go depth ' + DEPTH)
  })
  cache.set(fen, r)
  return r
}
const only = process.argv[2]
const shared = new Set(['french','caro','scandinavian','alekhine','pirc','sicilian','petrov','philidor'])
for (const g of [...GAMBITS, ...OPENINGS.map((o) => ({ ...o, lines: [] }))]) {
  if (only && !only.split(',').includes(g.id)) continue
  const known = new Set()
  for (const l of [...g.lines, ...THEORY[g.id]]) {
    let k = ''
    for (const [, n, s] of l.moves.matchAll(/\{([^}]*)\}|(\S+)/g)) s ? (k += ' ' + s) : known.add(k)
  }
  for (const l of THEORY[g.id]) {
    if (process.argv[3] && !process.argv[3].split(',').includes(l.id)) continue
    if (shared.has(l.id) && g.id !== 'evans') continue
    const c = new Chess(), flags = [], miss = []
    let k = '', bad = false
    for (const [, , s] of l.moves.matchAll(/\{([^}]*)\}|(\S+)/g)) {
      if (!s) continue
      k += ' ' + s
      const before = c.fen()
      let m
      try { m = c.move(s) } catch { flags.push('НЕЛЕГАЛЬНО ' + s); bad = true; break }
      if (!known.has(k)) miss.push(c.history().length + '.' + s)
      if (c.history().length < 4) continue
      const a = await ev(before), b = await ev(c.fen())
      const loss = (m.color === 'w' ? 1 : -1) * (a.v - b.v)
      if (loss > (m.color === g.side ? 0.45 : 0.9)) flags.push(`${m.color === g.side ? 'МЫ' : 'соп'} ${c.history().length}.${s} -${loss.toFixed(1)} (${a.best})`)
    }
    const e = bad ? { v: '?' } : await ev(c.fen())
    console.log(`${g.id}/${l.id} итог ${e.v} | ${flags.join('; ')}`)
  }
}
process.exit(0)
