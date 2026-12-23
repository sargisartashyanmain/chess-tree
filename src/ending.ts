import type { Chess } from 'chess.js'
import { t } from './i18n'
import type { Outcome, Side } from './state'

/** Чем закончилась партия по правилам. null — игра продолжается. */
export function ending(chess: Chess, side: Side): { result: Outcome; text: string } | null {
  if (chess.isCheckmate()) return chess.turn() === side ? { result: 'loss', text: t('Вам поставили мат.') } : { result: 'win', text: t('Мат на доске.') }
  if (chess.isStalemate()) return { result: 'draw', text: t('Пат.') }
  if (chess.isInsufficientMaterial()) return { result: 'draw', text: t('Материала для мата не осталось.') }
  if (chess.isThreefoldRepetition()) return { result: 'draw', text: t('Позиция повторилась трижды.') }
  if (chess.isDraw()) return { result: 'draw', text: t('Прошло 50 ходов без взятий и ходов пешек.') }
  return null
}
