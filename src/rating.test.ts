import { describe, expect, it } from 'vitest'
import { PUZZLES } from './puzzles'
import { TEST_LENGTH, estimate, nextTestPuzzle, weakest, type Answer } from './rating'

/** Повторяемый генератор случайных чисел. */
function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

function take(strength: number, random: () => number) {
  const answers: Answer[] = []
  while (answers.length < TEST_LENGTH) {
    const puzzle = nextTestPuzzle(PUZZLES, answers, random)
    answers.push({ puzzle, ok: random() < 1 / (1 + 10 ** ((puzzle.rating - strength) / 400)) })
  }
  return answers
}

describe('тест рейтинга', () => {
  it.each([800, 1200, 1600, 2000])('в среднем находит силу %i', (strength) => {
    const random = seeded(strength)
    const results = Array.from({ length: 150 }, () => estimate(take(strength, random)).rating)
    const mean = results.reduce((a, b) => a + b, 0) / results.length
    expect(Math.abs(mean - strength)).toBeLessThan(130)
  })
  it('не повторяет задачи и держится в границах базы', () => {
    const answers = take(1500, seeded(7))
    expect(new Set(answers.map((a) => a.puzzle.id)).size).toBe(TEST_LENGTH)
    const none = answers.map((a) => ({ ...a, ok: false }))
    expect(estimate(none).rating).toBeGreaterThanOrEqual(400)
    expect(weakest(none)).toBeNull()
  })
})
