// Все тексты сайта, которые нужно перевести: содержание уроков и строки интерфейса.
import fs from 'node:fs'
import path from 'node:path'
import { ENDGAMES } from '../src/data/endgames.ts'
import { EXAMPLES } from '../src/data/examples.ts'
import { GAMBITS } from '../src/data/gambits.ts'
import { OPENINGS } from '../src/data/openings.ts'
import { STAGES, topics } from '../src/data/roadmap.ts'
import { GROUPS, MAIN, THEORY } from '../src/data/theory.ts'
import { ENDGAME, MIDDLEGAME } from '../src/data/themes.ts'

const notes = (moves) => [...moves.matchAll(/\{([^}]*)\}/g)].map((m) => m[1])

export function strings(root) {
  const src = path.join(root, 'src')
  const files = fs.readdirSync(src, { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !/test|data|i18n/.test(f)).sort()
  const ui = files.flatMap((f) => {
    const code = fs.readFileSync(path.join(src, f), 'utf8')
    const calls = [...code.matchAll(/\bt\(\s*'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1])
    const plurals = [...code.matchAll(/plural\([^,]+, '([^']+)', '[^']+', '([^']+)'\)/g)].flatMap((m) => [m[1], m[2]])
    // t(условие ? 'а' : 'б') тоже переводится.
    const either = [...code.matchAll(/\bt\([^')(]*\? '([^']+)' : '([^']+)'\)/g)].flatMap((m) => [m[1], m[2]])
    return [...calls, ...plurals, ...either]
  })
  const road = STAGES.flatMap((s) => [s.name, s.text, ...topics(s).flatMap((x) => [x.name, x.text, ...x.points])])
  const themes = [...MIDDLEGAME, ...ENDGAME].flatMap((x) => [x.name, x.tip])
  const endgames = ENDGAMES.flatMap((e) => [e.name, e.tip, ...e.lessons.flatMap((l) => [l.name, ...notes(l.moves)])])
  const examples = Object.values(EXAMPLES).flat().flatMap((e) => [e.name, e.setup, ...e.notes])
  const gambits = GAMBITS.flatMap((g) => [g.name, g.idea, g.white, g.black, g.beware, ...g.lines.flatMap((l) => [l.name, MAIN[`${g.id}/${l.id}`][1], ...notes(l.moves)])])
  const openings = OPENINGS.flatMap((g) => [g.name, g.idea, g.white, g.black, g.beware, ...g.lines.flatMap((l) => [l.name, l.answer, ...notes(l.moves)])])
  const theory = [...GROUPS.map((g) => g.name), ...GAMBITS.flatMap((g) => THEORY[g.id].flatMap((l) => [l.name, l.answer, ...notes(l.moves)]))]
  return [...new Set([ui, road, themes, endgames, examples, gambits, openings, theory].flat().filter((x) => x && /[а-яё]/i.test(x)))]
}
