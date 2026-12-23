import { expect, test } from 'vitest'
import { growthOf, longAway } from '../src/growth'
import { EMPTY } from '../src/state'

const days = (...list) => ({ ...EMPTY, days: Object.fromEntries(list.map((d) => [d, {}])) })
test('Росток растёт от дней занятий и пройденного пути', () => {
  expect(growthOf(EMPTY, 0)).toBe(1)
  expect(growthOf(days('2026-12-01', '2026-12-03', '2026-12-05', '2026-12-07', '2026-12-09'), 0)).toBe(2)
  expect(growthOf(EMPTY, 0.5)).toBe(3)
  expect(growthOf(EMPTY, 1)).toBe(4)
})
test('листья желтеют только после недели без занятий', () => {
  expect(longAway(EMPTY, '2026-12-23')).toBe(false)
  expect(longAway(days('2026-12-16'), '2026-12-23')).toBe(false)
  expect(longAway(days('2026-12-15'), '2026-12-23')).toBe(true)
})
