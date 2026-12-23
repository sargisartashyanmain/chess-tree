import { useSyncExternalStore } from 'react'
import { t } from './i18n'
import { phaseOf } from './seasons'
import marble from './textures/marble.webp'
import wood from './textures/wood.webp'

/** Внешний вид: хранится отдельно от прогресса, у каждого устройства свой. */
export const THEMES = { dark: t('Тёмная'), light: t('Светлая'), night: t('Ночной турнир'), book: t('Старая книга'), marble: t('Мрамор'), system: t('Как в системе') }
/** Фон страницы: им же красится полоса браузера на телефоне. Повторён в index.html, чтобы страница не мигала. */
const GROUND: Record<string, string> = { dark: '#14281f', light: '#eef3ec', night: '#10182b', book: '#f3e9d3', marble: '#eceef0' }
/** Светлое поле, тёмное поле, буквы и цифры на светлом и на тёмном. */
export const BOARDS = {
  wood: { name: t('Дерево'), colors: ['#ecd9b4', '#ad7448', '#7a4a28', '#fdf3df'] },
  green: { name: t('Сукно'), colors: ['#eeedd5', '#6f9457', '#466234', '#fbfbea'] },
  blue: { name: t('Море'), colors: ['#dfe7ec', '#6f93ab', '#3d5f76', '#f4f9fc'] },
  violet: { name: t('Сирень'), colors: ['#e9e3f2', '#8f7ab5', '#5d4787', '#f8f5fd'] },
  grey: { name: t('Газета'), colors: ['#e6e6e3', '#96968f', '#55554f', '#ffffff'] },
  night: { name: t('Ночь'), colors: ['#c6d1e6', '#55709b', '#33496e', '#f2f6ff'] },
  book: { name: t('Гравюра'), colors: ['#f7efdc', '#cdb68c', '#6b5230', '#3a2a14'] },
  marble: { name: t('Мрамор'), colors: ['#eff0ee', '#7f8f8c', '#4a5855', '#ffffff'] },
}
/** Рисунок поверх полей: для светлых и для тёмных. */
const HATCH = 'repeating-linear-gradient(45deg, rgb(58 42 20 / 0.42) 0 1px, transparent 1px 5px)'
const TEXTURE: Partial<Record<keyof typeof BOARDS, [string, string]>> = {
  wood: [`url(${wood})`, `url(${wood})`],
  marble: [`url(${marble})`, `url(${marble})`],
  book: ['none', HATCH],
}
/** Большие темы приносят свою доску и фигуры. Потом их можно сменить отдельно. */
const KIT: Partial<Record<keyof typeof THEMES, Pick<Look, 'board' | 'pieces'>>> = {
  night: { board: 'night', pieces: 'flat' },
  book: { board: 'book', pieces: 'classic' },
  marble: { board: 'marble', pieces: 'classic' },
}
/** Рисунок дерева или камня для объёмной доски. */
export const textureOf = (board: Look['board']) => (board === 'wood' ? wood : board === 'marble' ? marble : null)
/** Из чего сделаны объёмные фигуры: светлые и тёмные. */
export const MATTER: Record<keyof typeof PIECES, [string, string]> = { classic: ['#f4ecdc', '#2b2724'], wood: ['#e7bd80', '#5a3218'], flat: ['#ffffff', '#33323c'], forest: ['#f3deb3', '#3f5a36'], neon: ['#39d8e6', '#d63fae'], letters: ['#fff6e2', '#2b2622'] }
export const PIECES = { classic: t('Классические'), wood: t('Деревянные'), flat: t('Силуэты'), forest: t('Лесные'), neon: t('Неон'), letters: t('Буквы') }
export const COORDS = { off: t('Скрыть'), normal: t('Обычные'), large: t('Крупные') }
export const SPEEDS = { off: t('Без анимации'), fast: t('Быстро'), normal: t('Обычно'), slow: t('Медленно') }
export const VIEWS = { flat: t('Плоская'), solid: t('Объёмная') }
export const FESTIVE = { on: t('Показывать'), off: t('Не показывать') }
export const MS = { off: 0, fast: 110, normal: 220, slow: 480 }

export interface Look {
  theme: keyof typeof THEMES
  board: keyof typeof BOARDS
  pieces: keyof typeof PIECES
  coords: keyof typeof COORDS
  speed: keyof typeof SPEEDS
  view: keyof typeof VIEWS
  festive: keyof typeof FESTIVE
}
const KEY = 'chess-look'
const DEFAULT: Look = { theme: 'dark', board: 'wood', pieces: 'classic', coords: 'normal', speed: 'normal', view: 'flat', festive: 'on' }

/** Незнакомые значения заменяет обычными. */
export function cleanLook(x: unknown): Look {
  const raw = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>
  const one = <K extends keyof Look>(key: K, allowed: object) => (typeof raw[key] === 'string' && Object.hasOwn(allowed, raw[key]) ? (raw[key] as Look[K]) : DEFAULT[key])
  return { theme: one('theme', THEMES), board: one('board', BOARDS), pieces: one('pieces', PIECES), coords: one('coords', COORDS), speed: one('speed', SPEEDS), view: one('view', VIEWS), festive: one('festive', FESTIVE) }
}
function load(): Look {
  try {
    return cleanLook(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
  } catch {
    return DEFAULT
  }
}

let look = load()
const listeners = new Set<() => void>()
const light = window.matchMedia('(prefers-color-scheme: light)')

function apply() {
  const root = document.documentElement
  const [a, b] = BOARDS[look.board].colors
  const [texA, texB] = TEXTURE[look.board] ?? ['none', 'none']
  root.dataset.theme = look.theme === 'system' ? (light.matches ? 'light' : 'dark') : look.theme
  // До загрузки стилей фон красит страница, дальше — стили.
  root.style.background = ''
  root.style.setProperty('--sq-light', a)
  root.style.setProperty('--sq-dark', b)
  root.style.setProperty('--tex-light', texA)
  root.style.setProperty('--tex-dark', texB)
  root.dataset.phase = phaseOf()
  root.dataset.motion = look.speed === 'off' ? 'off' : 'on'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', GROUND[root.dataset.theme])
  listeners.forEach((l) => l())
}
export function startLook() {
  apply()
  light.addEventListener('change', apply)
  // Вкладку могли оставить открытой с утра.
  document.addEventListener('visibilitychange', () => document.hidden || apply())
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    look = load()
    apply()
  })
}
/** Можно ли двигать и мигать: так решают и настройки сайта, и настройки системы. */
export const lively = () => look.speed !== 'off' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
export function setLook(patch: Partial<Look>) {
  // Уходя из большой темы, возвращаем обычную доску, если её не меняли.
  const from = KIT[look.theme]
  const kit = patch.theme && (KIT[patch.theme] ?? (from && from.board === look.board ? { board: DEFAULT.board, pieces: DEFAULT.pieces } : {}))
  look = { ...look, ...kit, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(look))
  } catch {
    // Хранилище недоступно: вид держится до закрытия вкладки.
  }
  apply()
}
export const useLook = () =>
  useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, () => look)
