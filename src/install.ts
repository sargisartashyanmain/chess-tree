import { useSyncExternalStore } from 'react'

interface InstallEvent extends Event { prompt: () => Promise<unknown> }
let event: InstallEvent | null = null
const listeners = new Set<() => void>()
function set(next: InstallEvent | null) {
  event = next
  listeners.forEach((l) => l())
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  set(e as InstallEvent)
})
window.addEventListener('appinstalled', () => set(null))

/** Предложение браузера установить сайт. null — браузер его не показывал. */
export const useInstall = () =>
  useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, () => event)
export async function install() {
  await event?.prompt()
  set(null)
}
export const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** Сайт работает без интернета: файлы хранит service worker. */
export function startOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  // Установленному приложению движок нужен и без интернета: сохраняем его заранее.
  if (installed())
    navigator.serviceWorker.ready.then(() => {
      for (const kind of ['js', 'wasm']) fetch(`${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.${kind}`).catch(() => {})
    })
}
