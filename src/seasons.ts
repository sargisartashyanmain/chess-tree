export type Phase = 'morning' | 'day' | 'evening' | 'night'
export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export type Holiday = 'newyear' | 'chess' | 'halloween'

export function phaseOf(d = new Date()): Phase {
  const h = d.getHours()
  return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'day' : h >= 17 && h < 22 ? 'evening' : 'night'
}
export const seasonOf = (d = new Date()): Season => (['winter', 'spring', 'summer', 'autumn'] as const)[Math.floor(((d.getMonth() + 1) % 12) / 3)]

/** Новый год с 20 декабря по 8 января, День шахмат 20 июля, Хэллоуин в последние дни октября. */
export function holidayOf(d = new Date()): Holiday | null {
  const [m, day] = [d.getMonth() + 1, d.getDate()]
  if ((m === 12 && day >= 20) || (m === 1 && day <= 8)) return 'newyear'
  if (m === 7 && day === 20) return 'chess'
  if (m === 10 && day >= 29) return 'halloween'
  return null
}
