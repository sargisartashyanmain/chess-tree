import type { Move } from 'chess.js'
import { t } from './i18n'
import { LESSONS } from './lessons'
import type { Candidate } from './levels'
import type { Side } from './state'
import { movesFor } from './tree'

/** Сколько сотых пешки соперник добавляет ходу, который ему по душе. */
interface Taste {
  check?: number
  capture?: number
  /** Ход фигурой к чужому королю. */
  attack?: number
  /** Вывод ферзя в первые десять ходов. */
  queen?: number
  pawn?: number
  castle?: number
  /** Размен фигуры на равную. */
  trade?: number
}
export interface Character {
  name: string
  /** Рисунок на карточке. */
  piece: string
  style: string
  /** Чем его бить. */
  weak: string
  /** Дебюты с уроками на сайте, которые он играет за белых и за чёрных. */
  openings: Record<Side, string[]>
  taste: Taste
}

/** По одному на уровень: порядок как в LEVELS. */
export const CHARACTERS: Character[] = [
  { name: t('Тёма'), piece: 'P', style: t('Только учится. Рано выводит ферзя и радуется каждому шаху.'), weak: t('Часто отдаёт фигуры даром. Проверяйте, что можно взять.'), openings: { w: [], b: [] }, taste: { queen: 90, check: 90 } },
  { name: t('Лиза'), piece: 'B', style: t('Осторожная. Двигает пешки, рокирует и ждёт.'), weak: t('Отдаёт центр. Занимайте его и готовьте атаку.'), openings: { w: [], b: ['caro-black'] }, taste: { pawn: 45, castle: 80, trade: 30 } },
  { name: t('Марко'), piece: 'N', style: t('Любит гамбиты и жертвует пешку уже в дебюте.'), weak: t('Если взять пешку и спокойно развиться, ему нечем её отыграть.'), openings: { w: ['evans', 'kings', 'scotch', 'danish', 'queens'], b: ['budapest', 'benko'] }, taste: { attack: 30, check: 25, capture: 10 } },
  { name: t('Вера'), piece: 'Q', style: t('Атакует короля при первой возможности.'), weak: t('Забывает о защите. Отбейте атаку, и её король останется один.'), openings: { w: ['scotch', 'morra'], b: ['sicilian-black'] }, taste: { attack: 32, check: 28 } },
  { name: t('Артур'), piece: 'R', style: t('Меняет фигуры и дожимает в эндшпиле.'), weak: t('Не любит сложную игру. Избегайте разменов.'), openings: { w: ['queens', 'italian'], b: ['caro-black', 'french-black'] }, taste: { trade: 24, castle: 15 } },
  { name: t('София'), piece: 'K', style: t('Знает теорию и терпеливо ждёт вашей ошибки.'), weak: t('Ошибается редко. Держите фигуры под защитой и не спешите.'), openings: { w: ['italian', 'queens', 'evans'], b: ['sicilian-black', 'french-black', 'marshall'] }, taste: { castle: 6 } },
  { name: t('Машина'), piece: 'K', style: t('Движок без характера и поблажек.'), weak: t('Слабых мест нет. Цель — продержаться подольше.'), openings: { w: [], b: [] }, taste: {} },
]

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

/** Насколько ход в характере соперника, в сотых пешки. */
export function liking(taste: Taste, m: Move): number {
  let sum = 0
  if (/[+#]/.test(m.san)) sum += taste.check ?? 0
  if (m.captured) sum += taste.capture ?? 0
  if (m.captured && m.piece !== 'p' && VALUE[m.captured] === VALUE[m.piece]) sum += taste.trade ?? 0
  if (m.san.startsWith('O-O')) sum += taste.castle ?? 0
  if (m.piece === 'p') sum += taste.pawn ?? 0
  if (m.piece === 'q' && Number(m.before.split(' ')[5]) <= 10) sum += taste.queen ?? 0
  if (taste.attack && m.piece !== 'p' && m.piece !== 'k') {
    const rows = m.before.split(' ')[0].split('/')
    const king = m.color === 'w' ? 'k' : 'K'
    const y = rows.findIndex((r) => r.includes(king))
    const x = [...rows[y].slice(0, rows[y].indexOf(king))].reduce((n, c) => n + (/\d/.test(c) ? Number(c) : 1), 0)
    const far = (s: string) => Math.max(Math.abs(s.charCodeAt(0) - 97 - x), Math.abs(8 - Number(s[1]) - y))
    if (far(m.to) < far(m.from) && far(m.to) <= 3) sum += taste.attack
  }
  return sum
}

/** Поправляет оценки движка на вкус соперника. Мат не трогаем. */
export function flavour(character: Character, fen: string, list: Candidate[]): Candidate[] {
  const moves = new Map(movesFor(fen).map((m) => [m.lan, m]))
  return list.map((c) => {
    const m = moves.get(c.uci)
    return m && Math.abs(c.score) < 100_000 ? { ...c, score: c.score + liking(character.taste, m) } : c
  })
}

/** Ход из любимого дебюта, если партия идёт по одному из вариантов. */
export function bookMove(character: Character, side: Side, trail: Move[], random = Math.random): string | null {
  const next = character.openings[side]
    .flatMap((id) => LESSONS[id].chapters)
    .filter((c) => c.moves.length > trail.length && trail.every((m, i) => c.moves[i].lan === m.lan))
    .map((c) => c.moves[trail.length].lan)
  return next.length ? next[Math.floor(random() * next.length)] : null
}
