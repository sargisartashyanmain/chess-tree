import type { IconName } from './Icon'
import { t } from './i18n'
import type { Tier } from './Medal'
import { addDays } from './schedule'
import type { Progress } from './state'

export interface Achievement { id: string; name: string; text: string; icon: IconName; tier: Tier; done: number; goal: number }

/** Самая длинная серия дней подряд. */
export function longestStreak(days: Record<string, unknown>) {
  let best = 0
  let row = 0
  let previous = ''
  for (const day of Object.keys(days).sort()) {
    row = previous && addDays(previous, 1) === day ? row + 1 : 1
    best = Math.max(best, row)
    previous = day
  }
  return best
}

const GOLD = ['master', 'month', 'machine', 'strong']
const SILVER = ['solver', 'reader', 'memory', 'fast', 'blind', 'club']

/** Считаем прямо из прогресса: хранить отдельно нечего, и после переноса на другое устройство всё на месте. */
export function achievements(p: Progress): Achievement[] {
  const solved = Object.values(p.puzzles).filter((x) => x === 'ok').length
  const row = longestStreak(p.days)
  const reviews = Object.values(p.days).reduce((n, d) => n + d.reviews, 0)
  const top = Math.max(0, ...p.games.filter((g) => g.result === 'win').map((g) => g.level))
  const fixed = Object.keys(p.mistakes).filter((k) => !p.reviews[`m:${k}`]).length
  const rating = p.rated >= 10 ? Math.max(p.rating, ...Object.values(p.days).map((d) => d.rating)) : 0
  const list: [string, string, string, IconName, number, number][] = [
    ['first', t('Первый шаг'), t('Решить первую задачу'), 'puzzles', solved, 1],
    ['solver', t('Решатель'), t('Решить 100 задач'), 'puzzles', solved, 100],
    ['master', t('Мастер задач'), t('Решить 500 задач'), 'puzzles', solved, 500],
    ['week', t('Неделя без пропусков'), t('Заниматься 7 дней подряд'), 'clock', row, 7],
    ['month', t('Привычка'), t('Заниматься 30 дней подряд'), 'clock', row, 30],
    ['reader', t('Знаток теории'), t('Изучить 25 вариантов и примеров'), 'gambits', Object.keys(p.lessons).length, 25],
    ['memory', t('Крепкая память'), t('Повторить 50 раз'), 'review', reviews, 50],
    ['endgame', t('Техника'), t('Выиграть 5 классических окончаний'), 'endgame', Object.keys(p.endgames).length, 5],
    ['fixed', t('Работа над ошибками'), t('Исправить 10 ошибок из своих партий'), 'games', fixed, 10],
    ['fast', t('Быстрый расчёт'), t('Решить 15 задач за 3 минуты'), 'clock', p.blitz, 15],
    ['coords', t('Вся доска в голове'), t('Найти 20 полей за минуту'), 'board', p.vision.coords, 20],
    ['blind', t('Игра вслепую'), t('Дать 12 верных ответов вслепую'), 'eye', p.vision.blind, 12],
    ['club', t('Клубный уровень'), t('Победить соперника 4-го уровня или сильнее'), 'play', top, 4],
    ['machine', t('Человек против машины'), t('Победить соперника 7-го уровня'), 'play', top, 7],
    ['strong', t('Полторы тысячи'), t('Набрать рейтинг 1500 по задачам'), 'cup', rating, 1500],
  ]
  return list.map(([id, name, text, icon, done, goal]) => ({ id, name, text, icon, tier: GOLD.includes(id) ? 'gold' : SILVER.includes(id) ? 'silver' : 'bronze', done: Math.min(done, goal), goal }))
}
export const earned = (list: Achievement[]) => list.filter((a) => a.done >= a.goal)
