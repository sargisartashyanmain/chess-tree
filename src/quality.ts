import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import { t } from './i18n'
import { LESSONS } from './lessons'
import { movesFor } from './tree'

const cap = (cp: number) => Math.max(-1000, Math.min(1000, cp))
/** Шансы на победу в процентах при такой оценке. Формула как на Lichess, пороги ошибок — как на Chess.com. */
export const winning = (cp: number) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cap(cp))) - 1)

export type Quality = 'brilliant' | 'great' | 'best' | 'excellent' | 'good' | 'book' | 'inaccuracy' | 'mistake' | 'miss' | 'blunder'

/** Название и что оно значит. Порядок — от лучших к худшим. */
export const QUALITY: Record<Quality, { name: string; about: string }> = {
  brilliant: { name: t('Блестящий ход'), about: t('Жертва, которая себя оправдывает.') },
  great: { name: t('Сильный ход'), about: t('Все остальные ходы заметно хуже.') },
  best: { name: t('Лучший ход'), about: t('Сильнее здесь не сыграть.') },
  excellent: { name: t('Отличный ход'), about: t('Почти не уступает лучшему.') },
  good: { name: t('Хороший ход'), about: t('Нормальный ход, но есть точнее.') },
  book: { name: t('Ход из теории'), about: t('Так играют в уроках дебютов.') },
  inaccuracy: { name: t('Неточность'), about: t('Позиция стала немного хуже.') },
  mistake: { name: t('Ошибка'), about: t('Позиция заметно ухудшилась.') },
  miss: { name: t('Упущенный шанс'), about: t('Был ход, который давал большой перевес.') },
  blunder: { name: t('Грубая ошибка'), about: t('Ход резко портит позицию.') },
}
export const QUALITIES = Object.keys(QUALITY) as Quality[]
/** Ходы, вместо которых стоит показать лучший. */
export const isWeak = (q: Quality) => q === 'inaccuracy' || isBad(q)
export const isBad = (q: Quality) => q === 'mistake' || q === 'miss' || q === 'blunder'

const place = (fen: string) => fen.split(' ').slice(0, 3).join(' ')
let book: Set<string> | null = null
/** Есть ли такой ход в этой позиции в уроках дебютов. */
export function inBook(move: Move) {
  book ??= new Set(
    Object.values(LESSONS).filter((l) => l.section === 'gambits').flatMap((l) => l.chapters.flatMap((c) => c.moves.map((m) => `${place(m.before)}|${m.lan}`))),
  )
  return book.has(`${place(move.before)}|${move.lan}`)
}

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }

/** Сколько выиграет сторона, чей ход, если начнёт размен на этом поле. */
function exchange(fen: string, square: Square): number {
  const takes = movesFor(fen).filter((m) => m.to === square && m.captured && (!m.promotion || m.promotion === 'q'))
  if (!takes.length) return 0
  const cheapest = takes.reduce((a, b) => (VALUE[b.piece] < VALUE[a.piece] ? b : a))
  return Math.max(0, VALUE[cheapest.captured!] - exchange(cheapest.after, square))
}
/** Самая большая потеря среди фигур, которые может взять сторона, чей ход. Пешки не считаем. */
const danger = (fen: string) => Math.max(0, ...[...new Set(movesFor(fen).filter((m) => m.captured && m.captured !== 'p').map((m) => m.to))].map((s) => exchange(fen, s)))

/** Отдаёт ли ход фигуру или качество. Если фигура и так терялась, это не жертва. */
export function isSacrifice(move: Move): boolean {
  if (move.san.endsWith('#')) return false
  const [board, turn, castling, , half, full] = move.before.split(' ')
  // Под шахом нельзя «пропустить ход», поэтому угрозы до хода не считаем.
  const before = new Chess(move.before).isCheck() ? 0 : danger([board, turn === 'w' ? 'b' : 'w', castling, '-', half, full].join(' '))
  const won = (move.captured ? VALUE[move.captured] : 0) + (move.promotion ? VALUE[move.promotion] - 1 : 0)
  return danger(move.after) - before - won >= 2
}

export interface Facts {
  move: Move
  /** Предыдущий ход: обычный отбор фигуры не считаем находкой. */
  previous?: Move
  /** Шансы того, кто ходит, в процентах: после лучшего, второго по силе и этого хода. */
  best: number
  second: number | null
  mine: number
  /** Этот ход и есть лучший. */
  top: boolean
}

export const dropOf = ({ best, mine, top }: Pick<Facts, 'best' | 'mine' | 'top'>) => (top ? 0 : Math.max(0, best - mine))

export function classify(f: Facts): Quality {
  const { move, previous, best, second, mine, top } = f
  if (move.san.endsWith('#')) return 'best'
  const drop = dropOf(f)
  if (drop < 10 && inBook(move)) return 'book'
  const other = top ? second : best
  if (drop < 2 && mine >= 50 && other !== null && other < 90 && isSacrifice(move)) return 'brilliant'
  if (top) return second !== null && best - second >= 10 && !(move.captured && previous?.to === move.to) ? 'great' : 'best'
  if (drop < 2) return 'excellent'
  if (drop < 5) return 'good'
  if (drop < 10) return 'inaccuracy'
  // Большой перевес не взят, но партия не испорчена.
  if (best >= 75 && mine >= 40) return 'miss'
  return drop < 20 ? 'mistake' : 'blunder'
}
