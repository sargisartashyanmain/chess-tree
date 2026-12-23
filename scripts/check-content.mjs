// Проверяет варианты гамбитов и окончания: легальность ходов и оценку движка.
import { createRequire } from 'node:module'
import { Chess } from 'chess.js'
import { GAMBITS } from '../src/data/gambits.ts'
import { ENDGAMES } from '../src/data/endgames.ts'

// Движок в Node подменяет глобальный fetch, поэтому запоминаем его заранее.
const fetchUrl = globalThis.fetch
let onLine = () => {}
const sf = createRequire(import.meta.url)('stockfish')('lite-single', (l) => onLine(l))
await new Promise((r) => setTimeout(r, 1500))
const evaluate = (fen, depth) =>
  new Promise((resolve) => {
    let score = ''
    onLine = (l) => {
      const m = /score (cp|mate) (-?\d+)/.exec(l)
      if (m) score = m[1] === 'cp' ? +m[2] / 100 : `#${m[2]}`
      const b = /^bestmove (\S+)/.exec(l)
      if (b) resolve({ score, best: b[1] })
    }
    sf.processCommand(`position fen ${fen}`)
    sf.processCommand(`go depth ${depth}`)
  })

for (const g of process.argv.includes('--endgames') ? [] : GAMBITS)
  for (const line of g.lines) {
    const chess = new Chess()
    const out = []
    for (const san of line.moves.replace(/\{[^}]*\}/g, '').trim().split(/\s+/)) {
      const mv = chess.move(san)
      if (mv.color === g.side && !chess.isGameOver() && chess.history().length > 3) {
        const { score, best } = await evaluate(chess.fen(), 14)
        const mine = typeof score === 'number' ? -score : `x${score}`
        out.push(`${san}:${mine}(${best})`)
      }
    }
    console.log(`${g.id}/${line.id}`, out.join(' '), chess.isCheckmate() ? 'МАТ' : '')
  }
for (const e of ENDGAMES) {
  const { score, best } = await evaluate(e.fen, 22)
  let tb = '-'
  if (e.id !== 'breakthrough') {
    const r = await fetchUrl(`https://tablebase.lichess.ovh/standard?fen=${e.fen.replaceAll(' ', '_')}`)
    if (r.ok) { const j = await r.json(); tb = `${j.category} dtm=${j.dtm}` }
    await new Promise((r) => setTimeout(r, 700))
  }
  console.log(e.id, e.side, e.goal, 'движок', score, best, 'таблица', tb)
}
process.exit(0)
