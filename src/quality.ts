import { t } from './i18n'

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
