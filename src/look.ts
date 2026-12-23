import { useSyncExternalStore } from 'react'
import { t } from './i18n'

/** Внешний вид: хранится отдельно от прогресса, у каждого устройства свой. */
export const THEMES = { dark: t('Тёмная'), light: t('Светлая'), system: t('Как в системе') }
/** Светлое поле, тёмное поле, буквы и цифры на светлом и на тёмном. */
export const BOARDS = {
  wood: { name: t('Дерево'), colors: ['#ecd9b4', '#ad7448', '#7a4a28', '#fdf3df'] },
  green: { name: t('Сукно'), colors: ['#eeedd5', '#6f9457', '#466234', '#fbfbea'] },
  blue: { name: t('Море'), colors: ['#dfe7ec', '#6f93ab', '#3d5f76', '#f4f9fc'] },
  violet: { name: t('Сирень'), colors: ['#e9e3f2', '#8f7ab5', '#5d4787', '#f8f5fd'] },
  grey: { name: t('Газета'), colors: ['#e6e6e3', '#96968f', '#55554f', '#ffffff'] },
}
export const PIECES = { classic: t('Классические'), wood: t('Деревянные'), flat: t('Силуэты') }
export const COORDS = { off: t('Скрыть'), normal: t('Обычные'), large: t('Крупные') }
export const SPEEDS = { off: t('Без анимации'), fast: t('Быстро'), normal: t('Обычно'), slow: t('Медленно') }
export const MS = { off: 0, fast: 110, normal: 220, slow: 480 }

export interface Look {
  theme: keyof typeof THEMES
  board: keyof typeof BOARDS
  pieces: keyof typeof PIECES
  coords: keyof typeof COORDS
  speed: keyof typeof SPEEDS
}
const KEY = 'chess-look'
const DEFAULT: Look = { theme: 'dark', board: 'wood', pieces: 'classic', coords: 'normal', speed: 'normal' }

/** Незнакомые значения заменяет обычными. */
export function cleanLook(x: unknown): Look {
  const raw = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>
  const one = <K extends keyof Look>(key: K, allowed: object) => (typeof raw[key] === 'string' && Object.hasOwn(allowed, raw[key]) ? (raw[key] as Look[K]) : DEFAULT[key])
  return { theme: one('theme', THEMES), board: one('board', BOARDS), pieces: one('pieces', PIECES), coords: one('coords', COORDS), speed: one('speed', SPEEDS) }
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
  root.dataset.theme = look.theme === 'system' ? (light.matches ? 'light' : 'dark') : look.theme
  // До загрузки стилей фон красит страница, дальше — стили.
  root.style.background = ''
  root.style.setProperty('--sq-light', a)
  root.style.setProperty('--sq-dark', b)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', root.dataset.theme === 'light' ? '#eef3ec' : '#14281f')
  listeners.forEach((l) => l())
}
export function startLook() {
  apply()
  light.addEventListener('change', apply)
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    look = load()
    apply()
  })
}
export function setLook(patch: Partial<Look>) {
  look = { ...look, ...patch }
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
