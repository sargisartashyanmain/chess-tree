import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import { VALUE, exchange } from './classify'
import { describeTargets, pieceWord } from './describe'
import { t } from './i18n'

export interface Reason {
  /** Чем плох ход. */
  punish: string
  /** Что было упущено. */
  missed: string
}

const lower = (type: PieceSymbol) => {
  const s = pieceWord(type)
  return s[0].toLowerCase() + s.slice(1)
}
const swapTurn = (fen: string) => {
  const [board, turn, castling, , half, full] = fen.split(' ')
  return [board, turn === 'w' ? 'b' : 'w', castling, '-', half, full].join(' ')
}
/** Сколько выигрывает взятие: снятая фигура минус то, что отдадут за неё в ответ. */
const gain = (m: Move) => VALUE[m.captured!] - exchange(m.after, m.to)

/** Чем плох сыгранный ход. Судим только по тому, что видно на доске после ответа reply. */
function punish(move: Move, reply: Move | null, lost: boolean): string {
  if (!reply) return ''
  if (reply.san.endsWith('#')) return t('Сразу следует мат.')
  if (lost) return t('Дальше мат уже не остановить.')
  if (reply.captured) {
    const won = gain(reply) - (move.captured && reply.to === move.to ? VALUE[move.captured] : 0)
    if (won < 1) return ''
    const target = lower(reply.captured)
    const square = reply.to
    const safe = new Chess(move.after).attackers(square, move.color).length === 0
    if (square === move.to)
      return safe ? t('{piece} на {square} стоит без защиты и просто теряется.', { piece: pieceWord(reply.captured), square }) : t('{piece} на {square} попадает под удар: размен невыгоден.', { piece: pieceWord(reply.captured), square })
    const before = new Chess(move.before)
    if (before.attackers(square, move.color).includes(move.from)) return t('Ход снимает защиту с {square}: теперь теряется {target}.', { target, square })
    // Под шахом «пропустить ход» нельзя, поэтому прежнюю угрозу не ищем.
    if (!before.isCheck() && exchange(swapTurn(move.before), square) >= 1) return t('Угроза осталась без ответа: теряется {target} на {square}.', { target, square })
    return t('Теперь теряется {target} на {square}.', { target, square })
  }
  const goals = describeTargets(reply)
  const check = reply.san.endsWith('+')
  if (goals.length > 1) return t('В ответ нападают сразу на две цели: {a} и {b}.', { a: goals[0], b: goals[1] })
  if (check && goals.length) return t('В ответ следует шах с нападением на {a}.', { a: goals[0] })
  return ''
}

function missed(better: Move | null): string {
  if (!better) return ''
  if (better.san.endsWith('#')) return t('Здесь был мат в один ход.')
  if (better.captured) {
    if (gain(better) >= 1) return t('Можно было выиграть материал: {piece} на {square}.', { piece: lower(better.captured), square: better.to as Square })
    return ''
  }
  const goals = describeTargets(better)
  return goals.length > 1 ? t('Можно было напасть сразу на две цели: {a} и {b}.', { a: goals[0], b: goals[1] }) : ''
}

/** Почему ход слабый. lost — движок видит форсированный мат. Пустые строки, если коротко не объяснить. */
export const why = (move: Move, reply: Move | null, better: Move | null, lost = false): Reason => ({ punish: punish(move, reply, lost), missed: missed(better) })
