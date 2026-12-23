import { useSyncExternalStore } from 'react'

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
const read = () => window.location.hash.replace(/^#\/?/, '')

/** Части адреса после решётки: #/gambits/evans → ['gambits', 'evans']. */
export const useRoute = () => useSyncExternalStore(subscribe, read).split('/').filter(Boolean)
export const href = (...parts: string[]) => `#/${parts.join('/')}`
