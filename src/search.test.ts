import { expect, test } from 'vitest'
import { relayout, search } from './search'

test('находит раздел, урок и вариант по началу слова', () => {
  expect(search('каро')[0].href).toBe('#/gambits/caro-black')
  expect(search('вилка')[0].href).toBe('#/middlegame/fork')
  expect(search('настр')[0].href).toBe('#/settings')
  expect(search('ПУТЬ')[0].href).toBe('#/roadmap')
})
test('понимает другую раскладку, «ё» и пустой запрос', () => {
  expect(relayout('rfhj')).toBe('каро')
  expect(search('rfhj')[0].href).toBe('#/gambits/caro-black')
  expect(search('приемы')[0].name).toMatch(/приём/i)
  expect(search('щщщщ')).toEqual([])
  expect(search('').length).toBeGreaterThan(10)
})
