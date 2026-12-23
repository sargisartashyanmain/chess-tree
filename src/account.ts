import { useSyncExternalStore } from 'react'

export interface User { name: string; email: string; photo: string }
/** off — вход не выполнен, waiting — копим изменения, old — вкладку пора обновить. */
export type Sync = 'off' | 'waiting' | 'saving' | 'saved' | 'offline' | 'failed' | 'old'
export interface Account { user: User | null; sync: Sync }

const KEY = 'chess-account'
/** Пока Firebase загружается, показываем, кто вошёл в прошлый раз. */
function remembered(): User | null {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return x && typeof x.name === 'string' ? { name: x.name, email: String(x.email ?? ''), photo: String(x.photo ?? '') } : null
  } catch {
    return null
  }
}

let account: Account = { user: remembered(), sync: 'off' }
const listeners = new Set<() => void>()

export function setAccountState(patch: Partial<Account>) {
  account = { ...account, ...patch }
  if ('user' in patch)
    try {
      if (patch.user) localStorage.setItem(KEY, JSON.stringify(patch.user))
      else localStorage.removeItem(KEY)
    } catch {
      // Хранилище недоступно: вход проживёт до закрытия вкладки.
    }
  listeners.forEach((l) => l())
}
export const useAccount = () =>
  useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, () => account)

/** Firebase нужен только тем, кто вошёл или собирается войти. */
export const loadCloud = () => import('./cloud')

/** После первого кадра, чтобы не задерживать страницу. */
export function startAccount() {
  if (account.user) setTimeout(() => loadCloud().catch(() => setAccountState({ sync: 'offline' })), 800)
}
