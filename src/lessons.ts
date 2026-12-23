import type { Move } from 'chess.js'
import { ENDGAMES } from './data/endgames'
import { EXAMPLES } from './data/examples'
import { GAMBITS } from './data/gambits'
import { OPENINGS, type Opening } from './data/openings'
import { COMMON, GROUPS, MAIN, THEORY, type Group } from './data/theory'
import { ENDGAME, MIDDLEGAME } from './data/themes'
import { describe } from './describe'
import { t } from './i18n'
import { newGame, playTrail, type Game } from './game'
import { parseLine } from './lines'
import type { Progress } from './state'
import { byTheme, puzzleById, puzzleMoves } from './puzzles'

export interface Chapter {
  id: string
  name: string
  fen: string
  moves: Move[]
  notes: (string | undefined)[]
  /** Что видно в начальной позиции. */
  setup?: string
  side: 'w' | 'b'
  /** Только в дебютах: к какому ответу соперника относится вариант и что против него делать. */
  group?: Group
  answer?: string
}

export interface Lesson {
  id: string
  name: string
  /** Адрес раздела. */
  section: 'gambits' | 'middlegame' | 'endgame'
  /** Главная мысль и то, что полезно знать до разбора. */
  idea: string
  points: { title: string; text: string }[]
  chapters: Chapter[]
  /** Ключи частей в прогрессе: по ним считают изученное, не разбирая ходы. */
  keys: string[]
  /** Названия частей: их тоже видно, не разбирая ходы. */
  lines: { id: string; name: string }[]
  /** Тема задач для закрепления. Нет — значит, вместо задач розыгрыш с компьютером. */
  tasks?: string
}

/** Пояснение к ходу повторяется во всех вариантах, где позиция та же. */
function shareNotes(chapters: Chapter[]): Chapter[] {
  const byPath = new Map<string, string>()
  const path = (c: Chapter, i: number) => c.moves.slice(0, i + 1).map((m) => m.lan).join(' ')
  for (const c of chapters) c.notes.forEach((n, i) => n && !byPath.has(path(c, i)) && byPath.set(path(c, i), n))
  return chapters.map((c) => ({ ...c, notes: c.notes.map((n, i) => n ?? byPath.get(path(c, i))) }))
}

/** Общие для нескольких гамбитов варианты засчитываются сразу во всех. */
const keyOf = (lesson: string, chapter: string) => `${COMMON.has(chapter) ? 'common' : lesson}/${chapter}`

const START_FEN = newGame().fen
const order = (c: Chapter) => GROUPS.findIndex((g) => g.id === c.group)

/** Основные варианты и остальные ответы соперника, сгруппированные по смыслу. */
const BOOK: Opening[] = [
  ...GAMBITS.map((g) => ({ ...g, lines: [...g.lines.map((l) => ({ ...l, group: MAIN[`${g.id}/${l.id}`][0], answer: MAIN[`${g.id}/${l.id}`][1] })), ...THEORY[g.id]] })),
  ...OPENINGS,
]
function openingChapters(g: Opening): Chapter[] {
  const chapters = g.lines.map((l) => ({ id: l.id, name: t(l.name), group: l.group, answer: t(l.answer), fen: START_FEN, side: g.side, ...parseLine(l.moves) }))
  return shareNotes(chapters)
    .map((c) => ({ ...c, notes: c.notes.map((n, i) => n ?? describe(c.moves[i])) }))
    .sort((a, b) => order(a) - order(b))
}

const gambits: Lesson[] = BOOK.map((g) => {
  let chapters: Chapter[] | undefined
  return {
  id: g.id,
  name: t(g.name),
  section: 'gambits',
  idea: t(g.idea),
  points: [
    { title: t('План белых'), text: t(g.white) },
    { title: t('План чёрных'), text: t(g.black) },
    { title: t('Осторожно'), text: t(g.beware) },
  ],
  // Ходы всех вариантов разбираются, только когда открывают урок.
  get chapters() {
    return (chapters ??= openingChapters(g))
  },
  keys: g.lines.map((l) => keyOf(g.id, l.id)),
  lines: g.lines.map((l) => ({ id: l.id, name: t(l.name) })),
  tasks: `gambit-${g.id}`,
}
})

const themes = (section: 'middlegame' | 'endgame') => (section === 'middlegame' ? MIDDLEGAME : ENDGAME).map((x): Lesson => ({
  id: x.id,
  name: t(x.name),
  section,
  idea: t(x.tip),
  points: [],
  chapters: EXAMPLES[x.id].map((e) => {
    const [last, ...moves] = puzzleMoves(puzzleById(e.puzzle))
    return { id: e.puzzle, name: t(e.name), fen: last.after, side: moves[0].color, setup: e.setup && t(e.setup), moves, notes: e.notes.map((n) => n && t(n)) }
  }),
  lines: EXAMPLES[x.id].map((e) => ({ id: e.puzzle, name: t(e.name) })),
  keys: EXAMPLES[x.id].map((e) => `${x.id}/${e.puzzle}`),
  tasks: x.id,
}))

const classic: Lesson[] = ENDGAMES.map((e) => ({
  id: e.id,
  name: t(e.name),
  section: 'endgame',
  idea: t(e.tip),
  points: [],
  lines: e.lessons.map((l, i) => ({ id: String(i + 1), name: t(l.name) })),
  keys: e.lessons.map((_, i) => `${e.id}/${i + 1}`),
  chapters: e.lessons.map((l, i) => ({ id: String(i + 1), name: t(l.name), fen: e.fen, side: e.side, ...parseLine(l.moves, e.fen) })),
}))

export const LESSONS: Record<string, Lesson> = Object.fromEntries(
  [...gambits, ...themes('middlegame'), ...themes('endgame'), ...classic].map((l) => [l.id, l]),
)

export const chapterKey = (l: Lesson, c: Chapter) => (l.section === 'gambits' ? keyOf(l.id, c.id) : `${l.id}/${c.id}`)
export const studied = (p: Progress, id: string) => LESSONS[id].keys.filter((k) => p.lessons[k]).length
export const solved = (p: Progress, theme: string) => byTheme(theme).filter((x) => p.puzzles[x.id] === 'ok').length

/** Все варианты урока одним деревом. Стволом становится открытый вариант, порядок веток всегда один. */
export function lessonTree(lesson: Lesson, chapter: Chapter): Game {
  const all = lesson.chapters.filter((c) => c.fen === chapter.fen).reduce((g, c) => playTrail(g, c.moves), newGame(chapter.fen))
  return playTrail(all, chapter.moves)
}

/** Как называется ветка, которая начинается ходами trail. */
export function branchName(lesson: Lesson, chapter: Chapter, trail: Move[]): string {
  const names = lesson.chapters.filter((c) => c.fen === chapter.fen && trail.every((m, k) => c.moves[k]?.lan === m.lan)).map((c) => c.name)
  return names.length > 1 ? t('{name} и ещё {n}', { name: names[0], n: names.length - 1 }) : (names[0] ?? '')
}

/** После какого полухода гамбит уже виден на доске. */
const KEY_PLY: Record<string, number> = { evans: 7, kings: 3, scotch: 7, danish: 5, morra: 5, queens: 3, benko: 6, budapest: 4, marshall: 16, italian: 5, 'sicilian-black': 2, 'french-black': 4, 'caro-black': 4 }

/** Ходы до позиции, с которой начинается сам гамбит или дебют. */
export function openingMoves(id: string): Move[] {
  const g = BOOK.find((x) => x.id === id)
  if (!g) return []
  return parseLine(g.lines[0].moves.replace(/\{[^}]*\}/g, '').trim().split(/\s+/).slice(0, KEY_PLY[id]).join(' ')).moves
}

const diagrams = new Map<string, { fen: string; side: 'w' | 'b' }>()
/** Позиция для картинки урока. */
export function diagram(lesson: Lesson): { fen: string; side: 'w' | 'b' } {
  let d = diagrams.get(lesson.id)
  if (!d) {
    const g = BOOK.find((x) => x.id === lesson.id)
    if (g) {
      d = { fen: openingMoves(g.id).at(-1)!.after, side: g.side }
    } else d = { fen: lesson.chapters[0].fen, side: lesson.chapters[0].side }
    diagrams.set(lesson.id, d)
  }
  return d
}

/** Номер хода, на котором вариант расходится с главным: с него и стоит начинать. */
export function fork(lesson: Lesson, chapter: Chapter): number {
  const main = lesson.chapters[0]
  if (chapter === main) return 0
  const i = chapter.moves.findIndex((m, k) => m.lan !== main.moves[k]?.lan)
  return Math.max(0, i) + 1
}
