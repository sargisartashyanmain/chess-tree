import { Chess, type Move, type PieceSymbol } from 'chess.js'
import { lang } from './i18n'

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
type Names = Record<PieceSymbol, string>

/** Слова для описания хода. acc — фигура, которую берут или на которую нападают. */
interface Words {
  nom: Names
  acc: Names
  goes: string
  takes: string
  on: string
  becomes: string
  check: string
  attacks: string
  and: string
  mates: string
  castles: string
}

const WORDS: Record<typeof lang, Words> = {
  ru: {
    nom: { p: 'Пешка', n: 'Конь', b: 'Слон', r: 'Ладья', q: 'Ферзь', k: 'Король' },
    acc: { p: 'пешку', n: 'коня', b: 'слона', r: 'ладью', q: 'ферзя', k: 'короля' },
    goes: 'идёт на', takes: 'берёт', on: 'на', becomes: 'и превращается в', check: 'с шахом', attacks: 'и нападает на', and: 'и',
    mates: 'ставит мат.', castles: 'Рокировка: король уходит из центра',
  },
  en: {
    nom: { p: 'The pawn', n: 'The knight', b: 'The bishop', r: 'The rook', q: 'The queen', k: 'The king' },
    acc: { p: 'the pawn', n: 'the knight', b: 'the bishop', r: 'the rook', q: 'the queen', k: 'the king' },
    goes: 'goes to', takes: 'takes', on: 'on', becomes: 'and becomes', check: 'with check', attacks: 'and attacks', and: 'and',
    mates: 'gives checkmate.', castles: 'Castling: the king leaves the centre',
  },
  es: {
    nom: { p: 'El peón', n: 'El caballo', b: 'El alfil', r: 'La torre', q: 'La dama', k: 'El rey' },
    acc: { p: 'el peón', n: 'el caballo', b: 'el alfil', r: 'la torre', q: 'la dama', k: 'el rey' },
    goes: 'va a', takes: 'captura', on: 'en', becomes: 'y se convierte en', check: 'con jaque', attacks: 'y ataca', and: 'y',
    mates: 'da mate.', castles: 'Enroque: el rey sale del centro',
  },
}

/** Незащищённые или более ценные фигуры, на которые нападает фигура, сделавшая ход. */
function targets(move: Move, w: Words): string[] {
  const chess = new Chess(move.after)
  const enemy = move.color === 'w' ? 'b' : 'w'
  const own = VALUE[move.promotion ?? move.piece]
  return chess
    .board()
    .flat()
    .filter((p) => p && p.color === enemy && p.type !== 'k')
    .filter((p) => chess.attackers(p!.square, move.color).includes(move.to))
    .filter((p) => VALUE[p!.type] > own || chess.attackers(p!.square, enemy).length === 0)
    .sort((a, b) => VALUE[b!.type] - VALUE[a!.type])
    .map((p) => `${w.acc[p!.type]} ${lang === 'ru' ? '' : `${w.on} `}${p!.square}`)
}

/** Фигуры, на которые нападает ход, с полями: «коня c6». */
export const describeTargets = (move: Move) => targets(move, WORDS[lang])
export const pieceWord = (type: PieceSymbol) => WORDS[lang].nom[type]

/** Описывает ход только по тому, что видно на доске. */
export function describe(move: Move): string {
  const w = WORDS[lang]
  const who = w.nom[move.piece]
  if (move.san.endsWith('#')) return `${who} ${w.mates}`
  const check = move.san.endsWith('+') ? ` ${w.check}` : ''
  if (move.san.startsWith('O-O')) return `${w.castles}${check}.`
  let text = move.captured
    ? `${who} ${w.takes} ${w.acc[move.captured]} ${w.on} ${move.isEnPassant() ? move.to[0] + move.from[1] : move.to}`
    : `${who} ${w.goes} ${move.to}`
  if (move.promotion) text += ` ${w.becomes} ${w.acc[move.promotion]}`
  text += check
  const hit = targets(move, w).slice(0, 2)
  return hit.length ? `${text} ${w.attacks} ${hit.join(` ${w.and} `)}.` : `${text}.`
}
