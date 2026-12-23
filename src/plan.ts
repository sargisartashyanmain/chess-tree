import { ENDGAMES } from './data/endgames'
import { dueItems, nextLine } from './due'
import { t } from './i18n'
import { LESSONS, studied } from './lessons'
import { dayKey } from './schedule'
import type { Progress } from './state'

export interface Task {
  id: string
  name: string
  detail: string
  done: number
  goal: number
  href: string
}

const REVIEWS = 5
const PUZZLES = 5

/** Занятие на сегодня: повторение, задачи, один вариант и одно окончание. */
export function dailyPlan(p: Progress, today = dayKey()): Task[] {
  const day = p.days[today]
  const tasks: Task[] = []
  const repeated = day?.reviews ?? 0
  const reviews = Math.min(REVIEWS, dueItems(p, today).length + repeated)
  if (reviews) tasks.push({ id: 'review', name: t('Повторить изученное'), detail: t('Варианты и задачи, которым подошёл срок'), done: Math.min(repeated, reviews), goal: reviews, href: '#/review' })
  tasks.push({ id: 'puzzles', name: t('Решить задачи'), detail: t('Сложность подобрана под рейтинг {rating}', { rating: p.rating }), done: Math.min(day?.puzzles ?? 0, PUZZLES), goal: PUZZLES, href: '#/puzzles' })
  const line = nextLine(p)
  if (line || day?.lessons)
    tasks.push({
      id: 'line',
      name: t('Изучить вариант'),
      detail: line ? `${line.lesson.name}. ${line.chapter.name}` : '',
      done: Math.min(day?.lessons ?? 0, 1),
      goal: 1,
      href: line ? `#/gambits/${line.lesson.id}/${line.chapter.id}` : '#/gambits',
    })
  // Когда все окончания разыграны, идём по кругу: по одному в день.
  const e = ENDGAMES.find((x) => !p.endgames[x.id]) ?? ENDGAMES[Number(today.slice(-2)) % ENDGAMES.length]
  const read = studied(p, e.id) === LESSONS[e.id].keys.length
  tasks.push({ id: 'endgame', name: t('Разыграть окончание'), detail: t(e.name), done: Math.min(day?.endgames ?? 0, 1), goal: 1, href: `#/endgame/${e.id}${read ? '/practice' : ''}` })
  return tasks
}
