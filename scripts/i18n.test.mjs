import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { strings } from './strings.mjs'

const root = new URL('..', import.meta.url).pathname
const all = strings(root)
const unique = (x) => [...new Set(x)].sort()
/** Поля доски без буквы фигуры: они не должны потеряться при переводе. */
const squares = (s) => unique(s.match(/(?<![a-z])[a-h][1-8](?!\d)/g) ?? [])
const holes = (s) => unique(s.match(/\{\w+\}/g) ?? [])

describe.each(['en', 'es'])('перевод %s', (lang) => {
  const words = JSON.parse(fs.readFileSync(`${root}/src/i18n/${lang}.json`, 'utf8'))
  it('есть для каждого текста сайта', () => {
    expect(all.filter((s) => !words[s])).toEqual([])
  })
  it('не содержит лишних строк и русских букв', () => {
    expect(Object.keys(words).filter((s) => !all.includes(s))).toEqual([])
    expect(Object.values(words).filter((s) => /[а-яё]/i.test(s))).toEqual([])
  })
  it('сохраняет поля доски и подстановки', () => {
    for (const s of all) {
      expect(squares(words[s]), s).toEqual(squares(s))
      expect(holes(words[s]), s).toEqual(holes(s))
    }
  })
})
