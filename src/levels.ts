/** Уровни соперника. noise — насколько случайно он выбирает между ходами, в сотых пешки. */
export interface Level { depth: number; lines: number; noise: number }
export const LEVELS: Level[] = [
  { depth: 1, lines: 60, noise: 260 },
  { depth: 2, lines: 60, noise: 140 },
  { depth: 4, lines: 40, noise: 80 },
  { depth: 6, lines: 20, noise: 45 },
  { depth: 8, lines: 10, noise: 22 },
  { depth: 11, lines: 4, noise: 8 },
  { depth: 15, lines: 1, noise: 0 },
]

/** С какого уровня начать при таком рейтинге по задачам. */
export const levelFor = (rating: number) => 1 + [1000, 1300, 1550, 1800, 2050, 2300].filter((r) => rating >= r).length

export interface Candidate { uci: string; score: number }
/** Чем хуже ход, тем реже он выпадает. На сильных уровнях почти всегда лучший. */
export function choose(list: Candidate[], noise: number, random = Math.random): string {
  const cap = (s: number) => Math.max(-1500, Math.min(1500, s))
  let best = list[0]
  let top = -Infinity
  for (const c of list) {
    const value = cap(c.score) + (noise ? -Math.log(-Math.log(random() || 1e-9)) * noise : 0)
    if (value > top) [best, top] = [c, value]
  }
  return best.uci
}
