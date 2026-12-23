/** Даты без времени: «2026-12-23» по часам пользователя. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fromDay = (day: string) => new Date(`${day}T12:00:00`)
export function addDays(day: string, n: number) {
  const d = fromDay(day)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}

export interface Review {
  /** Номер промежутка в STEPS. */
  step: number
  due: string
}
/** Через сколько дней повторять после каждого верного ответа. */
export const STEPS = [1, 3, 7, 16, 35, 90]

/** Верный ответ отодвигает повторение, ошибка начинает всё сначала. Раньше срока верный ответ ничего не меняет. */
export function nextReview(old: Review | undefined, ok: boolean, today: string): Review {
  if (!ok || !old) return { step: 0, due: addDays(today, STEPS[0]) }
  if (old.due > today) return old
  const step = Math.min(old.step + 1, STEPS.length - 1)
  return { step, due: addDays(today, STEPS[step]) }
}

/** Дней подряд с занятиями. Сегодняшний день ещё не потерян, поэтому без него серия не рвётся. */
export function streak(days: Record<string, unknown>, today: string) {
  let day = days[today] ? today : addDays(today, -1)
  let n = 0
  while (days[day]) {
    n++
    day = addDays(day, -1)
  }
  return n
}
