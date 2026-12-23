import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { lively } from './look'

const read = () => window.location.hash.replace(/^#\/?/, '')
let current = read()
const listeners = new Set<() => void>()
const commit = (path: string) => {
  current = path
  listeners.forEach((l) => l())
}

/** Загружает страницу заранее, чтобы переход не показывал пустоту. */
let prepare: (route: string[]) => Promise<unknown> = async () => {}
export const beforeRoute = (f: typeof prepare) => {
  prepare = f
}
const split = (path: string) => path.split('/').filter(Boolean)

/** Плавно меняем только страницы. Следующая задача или вариант урока открывается сразу. */
function screen(path: string) {
  const [section = '', id = '', sub = ''] = split(path)
  if (['gambits', 'middlegame', 'endgame'].includes(section)) return [section, id, sub === 'map' || sub === 'practice' ? sub : ''].join('/')
  return section === 'puzzles' ? `puzzles/${id === 'blitz' || id === 'weak' ? id : ''}` : section
}

/** Доска с карточки, на которую нажали, вырастает в большую доску урока. */
let source: HTMLElement | null = null
document.addEventListener('click', (e) => {
  source = (e.target as Element).closest?.('.card')?.querySelector<HTMLElement>('.diagram') ?? null
}, true)

window.addEventListener('hashchange', async () => {
  const next = read()
  const from = source
  source = null
  if (!document.startViewTransition || document.hidden || !lively() || screen(next) === screen(current)) return commit(next)
  await Promise.race([prepare(split(next)).catch(() => {}), new Promise((r) => setTimeout(r, 400))])
  // Пока страница грузилась, могли уйти на другую.
  if (read() !== next || current === next) return
  const grow = from?.isConnected && /^(gambits|middlegame|endgame)\/./.test(next)
  if (grow) from.style.viewTransitionName = 'big-board'
  let board: HTMLElement | null = null
  const transition = document.startViewTransition(async () => {
    flushSync(() => commit(next))
    // Уже загруженная страница появляется через мгновение после заготовки.
    for (let i = 0; i < 12 && document.querySelector('main.loading'); i++) await new Promise((r) => setTimeout(r, 8))
    board = grow ? document.querySelector('.stage .board-frame') : null
    if (board) board.style.viewTransitionName = 'big-board'
  })
  transition.ready.catch(() => {})
  transition.finished.catch(() => {}).finally(() => {
    if (board) board.style.viewTransitionName = ''
  })
})

/** Части адреса после решётки: #/gambits/evans → ['gambits', 'evans']. */
export const useRoute = () =>
  split(useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, () => current))
export const href = (...parts: string[]) => `#/${parts.join('/')}`
