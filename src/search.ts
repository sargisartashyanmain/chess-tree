import { STAGES, topics } from './data/roadmap'
import { t } from './i18n'
import { LESSONS } from './lessons'

/** low опускает мелкие находки под крупные: сначала урок, потом его варианты. */
export interface Entry { name: string; note: string; href: string; low?: number }

const pages: [string, string, string][] = [
  ['roadmap', t('Путь шахматиста'), t('Что учить на каждом рейтинге')],
  ['gambits', t('Дебюты'), t('Все дебюты')],
  ['middlegame', t('Миттельшпиль'), t('Все приёмы')],
  ['endgame', t('Эндшпиль'), t('Все окончания')],
  ['puzzles', t('Задачи'), t('Сложность под ваш рейтинг')],
  ['puzzles/blitz', t('Задачи на время'), t('Сколько решите за 3 минуты')],
  ['puzzles/weak', t('Слабые темы'), t('Задачи')],
  ['mistakes', t('Ошибки'), t('Задачи, решённые с ошибкой')],
  ['own', t('Ошибки из своих партий'), t('Задачи из ваших партий')],
  ['vision', t('Зрение доски'), t('Координаты, шахи и взятия, игра вслепую')],
  ['play', t('Партия с компьютером'), t('Соперник вашего уровня, после партии разбор')],
  ['friend', t('Игра с другом'), t('По ссылке, без регистрации')],
  ['games', t('Разбор своих партий'), t('С Lichess, Chess.com или из файла')],
  ['repertoire', t('Мой репертуар'), t('Свои варианты и заметки, импорт PGN')],
  ['review', t('Повторение'), t('Варианты и задачи, которым подошёл срок')],
  ['board', t('Свободная доска'), t('Дерево ходов и оценки')],
  ['test', t('Узнать свой рейтинг'), t('Короткий тест')],
  ['me', t('Профиль'), t('Аккаунт, сад, альбом наклеек и календарь')],
  ['classics', t('Великие партии'), t('Пять партий, которые помнят до сих пор')],
  ['stats', t('Мои результаты'), t('График, темы и достижения')],
  ['settings', t('Настройки'), t('Тема, доска, фигуры, звук, язык')],
]

let all: Entry[] | null = null
const entries = () =>
  (all ??= [
    ...pages.map(([to, name, note]) => ({ name, note, href: `#/${to}` })),
    ...Object.values(LESSONS).flatMap((l) => [
      { name: l.name, note: t('Урок'), href: `#/${l.section}/${l.id}` },
      { name: `${l.name}: ${l.tasks ? t('Задачи').toLowerCase() : t('Разыграть').toLowerCase()}`, note: t('Практика'), href: `#/${l.section}/${l.id}/practice`, low: 1.5 },
      ...l.lines.map((x) => ({ name: x.name, note: l.name, href: `#/${l.section}/${l.id}/${x.id}`, low: 2 })),
    ]),
    ...STAGES.flatMap((s) => topics(s).map((x) => ({ name: t(x.name), note: `${t('Путь')}: ${t(s.name)}`, href: '#/roadmap', low: 3 }))),
  ])

/** Без регистра, ударений и разницы между «е» и «ё». */
export const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const EN = "`qwertyuiop[]asdfghjkl;'zxcvbnm,."
const RU = 'ёйцукенгшщзхъфывапролджэячсмитьбю'
/** То же, набранное в другой раскладке: «rfhj» → «каро». */
export const relayout = (s: string) => [...s.toLowerCase()].map((c) => (EN.includes(c) ? RU[EN.indexOf(c)] : RU.includes(c) ? EN[RU.indexOf(c)] : c)).join('')

/** Чем меньше, тем выше в списке. null — не подходит. */
export function rank(entry: Entry, words: string[]): number | null {
  const name = plain(entry.name)
  const note = plain(entry.note)
  let sum = entry.low ?? 0
  for (const w of words) {
    const at = name.indexOf(w)
    if (at === 0) continue
    if (at > 0) sum += /[\s«(:—-]/.test(name[at - 1]) ? 1 : 4
    else if (note.includes(w)) sum += 6
    else return null
  }
  return sum
}

function find(list: Entry[], query: string) {
  const words = plain(query).split(/\s+/).filter(Boolean)
  return list
    .map((entry, i) => ({ entry, i, score: rank(entry, words) }))
    .filter((x) => x.score !== null)
    .sort((a, b) => a.score! - b.score! || a.i - b.i)
    .map((x) => x.entry)
}

export function search(query: string, list = entries()): Entry[] {
  if (!query.trim()) return list.slice(0, pages.length)
  const found = find(list, query)
  return (found.length ? found : find(list, relayout(query))).slice(0, 12)
}
