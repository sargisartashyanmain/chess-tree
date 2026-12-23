// Собирает src/data/puzzles.json из открытой базы задач Lichess (лицензия CC0),
// которую Lichess публикует на Hugging Face: https://huggingface.co/datasets/Lichess/chess-puzzles
// Запуск: node scripts/fetch-puzzles.mjs
import { writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'

const MIDDLE = ['fork', 'pin', 'skewer', 'discoveredAttack', 'sacrifice', 'deflection', 'attraction', 'trappedPiece', 'kingsideAttack', 'mateIn1', 'mateIn2', 'mateIn3', 'quietMove']
const END = ['pawnEndgame', 'rookEndgame', 'queenEndgame', 'bishopEndgame', 'knightEndgame', 'promotion', 'zugzwang']
const PER_THEME = 40
const PAGES = 90
const TOTAL = 6_157_341
const API = 'https://datasets-server.huggingface.co/rows?dataset=Lichess/chess-puzzles&config=default&split=train&length=100'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const rows = new Map()
for (let i = 0; i < PAGES; i++) {
  const url = `${API}&offset=${Math.floor(((i + 0.5) * TOTAL) / PAGES)}`
  let res = await fetch(url)
  for (let t = 0; !res.ok && t < 4; t++) {
    console.log('Пауза:', res.status)
    await sleep(30_000)
    res = await fetch(url)
  }
  if (!res.ok) throw new Error(`Сервер ответил ${res.status}`)
  // Оставляем проверенные задачи: много решений и хорошие отзывы.
  for (const { row } of (await res.json()).rows)
    if (row.NbPlays >= 300 && row.Popularity >= 80 && row.RatingDeviation <= 100 && row.Rating <= 2300) rows.set(row.PuzzleId, row)
  await sleep(700)
}
console.log('Подходящих задач', rows.size)

const used = new Map()
const pools = [...MIDDLE, ...END].map((theme) => {
  const phase = END.includes(theme) ? 'endgame' : 'middlegame'
  return { theme, phase, pool: [...rows.values()].filter((r) => r.Themes.includes(theme) && r.Themes.includes(phase)) }
})
// Редкие темы выбирают первыми, чтобы частые не разобрали их задачи.
pools.sort((a, b) => a.pool.length - b.pool.length)
for (const { theme, phase, pool } of pools) {
  const free = pool.filter((r) => !used.has(r.PuzzleId)).sort((a, b) => a.Rating - b.Rating)
  const n = Math.min(PER_THEME, free.length)
  for (let i = 0; i < n; i++) {
    const r = free[Math.floor((i * free.length) / n)]
    const [last, ...solution] = r.Moves.split(' ')
    const chess = new Chess(r.FEN)
    for (const uci of [last, ...solution]) chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
    if (solution.length % 2 === 0) throw new Error(`Решение кончается ходом соперника: ${r.PuzzleId}`)
    if (r.Themes.includes('mate') && !chess.isCheckmate()) throw new Error(`Нет мата: ${r.PuzzleId}`)
    used.set(r.PuzzleId, { id: r.PuzzleId, theme, phase, rating: r.Rating, before: r.FEN, last, moves: solution.join(' ') })
  }
  console.log(theme, `${pool.length} -> ${n}`, free[0]?.Rating, free.at(-1)?.Rating)
}
writeFileSync('src/data/puzzles.json', '[\n' + [...used.values()].map((p) => JSON.stringify(p)).join(',\n') + '\n]\n')
console.log('Всего', used.size)
