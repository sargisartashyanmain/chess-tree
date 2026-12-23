import { STAGES, type Topic } from './data/roadmap'
import { growthOf, saveGrowth } from './growth'
import { LESSONS, studied } from './lessons'
import type { Mark, Progress } from './progress'

/** Отметка вручную важнее автоматической. */
export function topicState(p: Progress, topic: Topic): Mark | null {
  if (p.marks[topic.id]) return p.marks[topic.id]
  const list = topic.lessons ?? []
  if (!list.length) return null
  if (list.every((id) => studied(p, id) === LESSONS[id].keys.length)) return 'done'
  return list.some((id) => studied(p, id) > 0) ? 'learning' : null
}

export const MAIN = STAGES.flatMap((s) => s.steps)
export const passed = (p: Progress, x: Topic) => ['done', 'skip'].includes(topicState(p, x) ?? '')

/** Пересчитывает рост Ростка и запоминает его для страниц без уроков. */
export function measure(p: Progress) {
  const share = MAIN.filter((x) => passed(p, x)).length / MAIN.length
  const growth = growthOf(p, share)
  saveGrowth(growth)
  return { growth, share }
}
