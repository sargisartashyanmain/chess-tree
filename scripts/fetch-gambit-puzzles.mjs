// Собирает src/data/gambit-puzzles.json: задачи из партий, где игрался нужный гамбит.
// Источник — открытая база Lichess (CC0) на Hugging Face. Запуск: node scripts/fetch-gambit-puzzles.mjs [italian,…]
// С названиями обновляет только их, остальные задачи не трогает.
import { readFileSync, writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'

const TAGS = {
  evans: ['Evans Gambit', /Evans_Gambit/, 'w'],
  kings: ['Kings_Gambit', /^Kings_Gambit/, 'w'],
  scotch: ['Scotch_Gambit', /Scotch_Gambit/, 'w'],
  danish: ['Danish_Gambit', /Danish_Gambit/, 'w'],
  morra: ['Smith-Morra Gambit', /Morra_Gambit/, 'w'],
  queens: ['Queens_Gambit', /^Queens_Gambit_(Accepted|Declined)/, 'w'],
  benko: ['Benko_Gambit', /Benko_Gambit/, 'b'],
  budapest: ['Budapest_Defense', /Budapest/, 'b'],
  marshall: ['Ruy_Lopez_Marshall_Attack', /Ruy_Lopez.*Marshall/, 'b'],
  italian: ['Italian_Game', /^Italian_Game(?!.*Evans)/, 'w'],
  'sicilian-black': ['Sicilian_Defense', /^Sicilian_Defense/, 'b'],
  'french-black': ['French_Defense', /^French_Defense/, 'b'],
  'caro-black': ['Caro-Kann_Defense', /^Caro-Kann_Defense/, 'b'],
}
const PER_GAMBIT = 24
const PAGES = 4
const API = 'https://datasets-server.huggingface.co/search?dataset=Lichess/chess-puzzles&config=default&split=train&length=100'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const only = process.argv[2]?.split(',') ?? Object.keys(TAGS)
const FILE = 'src/data/gambit-puzzles.json'
const out = JSON.parse(readFileSync(FILE, 'utf8')).filter((p) => !only.includes(p.theme.replace('gambit-', '')))
const taken = new Set([...JSON.parse(readFileSync('src/data/puzzles.json', 'utf8')), ...out].map((p) => p.id))

for (const [gambit, [query, tag, side]] of Object.entries(TAGS)) {
  if (!only.includes(gambit)) continue
  const pool = new Map()
  for (let page = 0; page < PAGES; page++) {
    const url = `${API}&query=${encodeURIComponent(query)}&offset=${page * 100}`
    let res = await fetch(url)
    for (let t = 0; !res.ok && t < 12; t++) {
      console.log('Пауза:', res.status)
      await sleep(15_000)
      res = await fetch(url)
    }
    if (!res.ok) throw new Error(`Сервер ответил ${res.status}`)
    for (const { row: r } of (await res.json()).rows) {
      const toMove = r.FEN.split(' ')[1] === 'w' ? 'b' : 'w'
      if (!r.OpeningTags?.some((t) => tag.test(t)) || toMove !== side || taken.has(r.PuzzleId)) continue
      if (r.NbPlays < 100 || r.Popularity < 75 || r.Rating > 2200 || r.Themes.includes('endgame')) continue
      pool.set(r.PuzzleId, { ...r, no: +r.FEN.split(' ')[5] })
    }
    await sleep(1000)
  }
  // Чем раньше позиция, тем больше она похожа на сам гамбит.
  const early = [...pool.values()].sort((a, b) => a.no - b.no).slice(0, PER_GAMBIT).sort((a, b) => a.Rating - b.Rating)
  for (const r of early) {
    const [last, ...solution] = r.Moves.split(' ')
    const chess = new Chess(r.FEN)
    for (const u of [last, ...solution]) chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
    taken.add(r.PuzzleId)
    out.push({ id: r.PuzzleId, theme: `gambit-${gambit}`, phase: 'opening', rating: r.Rating, before: r.FEN, last, moves: solution.join(' ') })
  }
  console.log(gambit, pool.size, '->', early.length, 'ходы', Math.min(...early.map((r) => r.no)), '–', Math.max(...early.map((r) => r.no)), 'рейтинг', early[0]?.Rating, early.at(-1)?.Rating)
}
writeFileSync(FILE, '[\n' + out.map((p) => JSON.stringify(p)).join(',\n') + '\n]\n')
