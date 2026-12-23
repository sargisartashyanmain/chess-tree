import type { Move } from 'chess.js'
import { LESSONS, chapterKey, fork, studied, type Chapter, type Lesson } from './lessons'
import { puzzleById } from './puzzles'
import { leaves, pathMoves } from './repertoire'
import { dayKey } from './schedule'
import type { Progress, Side } from './state'

const openings = Object.values(LESSONS).filter((l) => l.section === 'gambits')
/** Ключ варианта → первый урок, где он есть. */
const LINES = new Map<string, { lesson: string; chapter: string }>()
for (const l of openings) for (const k of l.keys) if (!LINES.has(k)) LINES.set(k, { lesson: l.id, chapter: k.slice(k.indexOf('/') + 1) })

export type Item = { kind: 'line' | 'my' | 'puzzle' | 'own'; key: string; due: string }

/** Всё, что пора повторить: сначала то, что ждёт дольше. */
export function dueItems(p: Progress, today = dayKey()): Item[] {
  const items: Item[] = []
  const add = (kind: Item['kind'], key: string, due = '') => due <= today && items.push({ kind, key, due })
  for (const key of LINES.keys()) if (p.lessons[key]) add('line', key, p.reviews[key]?.due)
  for (const [id, state] of Object.entries(p.puzzles)) if (state === 'fail' && !p.reviews[`p:${id}`]) add('puzzle', `p:${id}`)
  for (const [key, r] of Object.entries(p.reviews)) {
    if (key.startsWith('p:')) add('puzzle', key, r.due)
    else if (key.startsWith('m:')) {
      if (p.mistakes[key.slice(2)]) add('own', key, r.due)
    }
    else if (key.startsWith('my:') && leaves(p.repertoire[key[3] as Side]).includes(key.slice(5))) add('my', key, r.due)
  }
  return items.filter((i) => i.kind !== 'puzzle' || puzzleById(i.key.slice(2))).sort((a, b) => a.due.localeCompare(b.due))
}

/** Когда будет следующее повторение, если на сегодня ничего нет. */
export function nextDue(p: Progress, today = dayKey()): string | null {
  return Object.values(p.reviews).map((r) => r.due).filter((d) => d > today).sort()[0] ?? null
}

/** Вариант, который играют по памяти. */
export interface Recall {
  key: string
  title: string
  name: string
  moves: Move[]
  notes: (string | undefined)[]
  side: Side
  /** Сколько полуходов доска сыграет сама. */
  start: number
  /** Ход есть в другом варианте того же дебюта: это не ошибка. */
  known: (trail: Move[]) => boolean
  /** Адрес, где вариант объяснён. */
  source: string
}

export function lessonRecall(lesson: Lesson, chapter: Chapter): Recall {
  return {
    key: chapterKey(lesson, chapter),
    title: lesson.name,
    name: chapter.name,
    moves: chapter.moves,
    notes: chapter.notes,
    side: chapter.side,
    // До развилки ходы те же, что в главном варианте. Но несколько своих ходов оставляем всегда.
    start: Math.max(0, Math.min(fork(lesson, chapter) - 2, chapter.moves.length - 6)),
    known: (trail) => lesson.chapters.some((c) => trail.every((m, i) => c.moves[i]?.lan === m.lan)),
    source: `#/gambits/${lesson.id}/${chapter.id}`,
  }
}

export function ownRecall(p: Progress, side: Side, path: string, title: string): Recall {
  const own = p.repertoire[side]
  const moves = pathMoves(path)
  const prefix = (n: number) => moves.slice(0, n).map((m) => `/${m.lan}`).join('')
  return {
    key: `my:${side}:${path}`,
    title,
    name: '',
    moves,
    notes: moves.map((_, i) => own[prefix(i + 1)] || undefined),
    side,
    start: 0,
    known: (trail) => trail.map((m) => `/${m.lan}`).join('') in own,
    source: `#/repertoire/${side}`,
  }
}

export function itemRecall(p: Progress, item: Item, ownTitle: string): Recall | null {
  if (item.kind === 'my') return ownRecall(p, item.key[3] as Side, item.key.slice(5), ownTitle)
  const at = LINES.get(item.key)
  if (!at) return null
  const lesson = LESSONS[at.lesson]
  const chapter = lesson.chapters.find((c) => c.id === at.chapter)
  return chapter ? lessonRecall(lesson, chapter) : null
}

/** Первый неизученный вариант: сначала в том дебюте, который уже начат. */
export function nextLine(p: Progress): { lesson: Lesson; chapter: Chapter } | null {
  const open = openings.filter((l) => studied(p, l.id) < l.keys.length)
  const own = (l: Lesson) => l.keys.some((k) => p.lessons[k] && !k.startsWith('common/'))
  const lesson = open.find(own) ?? open[0]
  const chapter = lesson?.chapters.find((c) => !p.lessons[chapterKey(lesson, c)])
  return chapter ? { lesson, chapter } : null
}
