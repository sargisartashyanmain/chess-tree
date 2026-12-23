import { initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider, browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, deleteUser, indexedDBLocalPersistence, initializeAuth,
  onAuthStateChanged, reauthenticateWithPopup, signInWithPopup, signOut, type User,
} from 'firebase/auth'
import { connectFirestoreEmulator, deleteDoc, doc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore/lite'
import { setAccountState } from './account'
import { FIREBASE } from './firebase'
import { merge, same } from './merge'
import { getProgress, onProgress, replaceProgress, setName } from './progress'
import { EMPTY, VERSION, clean, fromFile, toFile, type Progress } from './state'

const app = initializeApp(FIREBASE)
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
const db = getFirestore(app)
if (import.meta.env.VITE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8085)
}

/** Копим изменения минуту: у бесплатной базы есть дневной предел записей. */
const PAUSE = 60_000
/** Как часто проверять аккаунт, когда человек возвращается на вкладку. */
const FRESH = 60_000

/** Последняя версия, общая для этого устройства и аккаунта. */
interface Link {
  uid: string
  base: Progress
  /** Запись, ответа на которую не дождались: from — что было здесь, state — что отправили. */
  sent: { n: number; from: Progress; state: Progress } | null
}
const LINK = 'chess-sync'
const DEVICE = 'chess-device'

function readLink(uid: string): Link {
  try {
    const x = JSON.parse(localStorage.getItem(LINK) ?? 'null')
    if (x?.uid === uid) return { uid, base: clean(x.base), sent: x.sent ? { n: Number(x.sent.n), from: clean(x.sent.from), state: clean(x.sent.state) } : null }
  } catch {
    // Испорченная запись — как новое устройство.
  }
  return { uid, base: EMPTY, sent: null }
}
const saveLink = (link: Link) => localStorage.setItem(LINK, JSON.stringify(link))
/** Случайный номер браузера. По нему понятно, дошла ли прошлая запись. */
function device() {
  let id = localStorage.getItem(DEVICE)
  if (!id) localStorage.setItem(DEVICE, (id = crypto.randomUUID().slice(0, 8)))
  return id
}

class Outdated extends Error {}
/** Читает аккаунт. Испорченное не трогаем: иначе пустота сотрёт прогресс на устройстве. */
function read(data: unknown): Progress {
  const text = String(data)
  const p = fromFile(text)
  if (!p) throw new Error('Не удалось прочитать прогресс из аккаунта')
  if (JSON.parse(text).version > VERSION) throw new Outdated()
  return p
}

let timer: ReturnType<typeof setTimeout> | undefined
let checked = 0
/** Мы сами кладём сюда прогресс из аккаунта: отправлять его обратно не нужно. */
let applying = false
let closing = false

function apply(p: Progress) {
  if (same(p, getProgress())) return
  applying = true
  replaceProgress(p)
  applying = false
}

async function exchange(user: User) {
  const ref = doc(db, 'users', user.uid)
  const id = device()
  let start = getProgress()
  // Firebase может повторить попытку, поэтому каждый раз читаем всё заново.
  const result = await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    const { sent, ...link } = readLink(user.uid)
    let { base } = link
    // Аккаунт могли удалить на другом устройстве. Тогда reload завершится ошибкой, и данные не вернутся в базу.
    if (!snap.exists() && localStorage.getItem(LINK)) await user.reload()
    if (!snap.exists()) base = EMPTY
    const theirs = snap.exists() ? read(snap.get('data')) : EMPTY
    const seen: Record<string, number> = { ...snap.get('seen') }
    if (sent && (seen[id] ?? 0) >= sent.n) {
      // Прошлая запись дошла, хотя ответа мы не видели.
      base = sent.state
      apply(merge(sent.from, getProgress(), base))
      saveLink({ uid: user.uid, base, sent: null })
    }
    start = getProgress()
    const next = merge(base, start, theirs)
    if (snap.exists() && same(next, theirs)) return next
    const n = Math.max(Date.now(), ...Object.values(seen).map((x) => x + 1))
    saveLink({ uid: user.uid, base, sent: { n, from: start, state: next } })
    const recent = Object.entries({ ...seen, [id]: n }).sort((x, y) => y[1] - x[1]).slice(0, 20)
    tx.set(ref, { data: toFile(next), seen: Object.fromEntries(recent), at: serverTimestamp() })
    return next
  })
  // Пока шёл обмен, человек мог решить ещё одну задачу.
  apply(merge(start, getProgress(), result))
  saveLink({ uid: user.uid, base: result, sent: null })
}

/** Обменивается с аккаунтом. Возвращает true, если всё сохранено. */
async function sync(pull: boolean): Promise<boolean> {
  const user = auth.currentUser
  if (!user || closing) return false
  clearTimeout(timer)
  timer = undefined
  // Вкладок может быть несколько: обмениваются по очереди.
  const once = async () => {
    const link = readLink(user.uid)
    if (!pull && !link.sent && same(link.base, getProgress())) return setAccountState({ sync: 'saved' })
    setAccountState({ sync: 'saving' })
    await exchange(user)
    checked = Date.now()
    setAccountState({ sync: 'saved' })
  }
  try {
    await (navigator.locks ? navigator.locks.request(LINK, once) : once())
    return true
  } catch (e) {
    if (auth.currentUser !== user) return false
    const code = (e as { code?: string }).code ?? ''
    const offline = !navigator.onLine || code === 'unavailable' || code === 'auth/network-request-failed'
    if (!offline) console.warn('Прогресс не сохранён:', e)
    setAccountState({ sync: e instanceof Outdated ? 'old' : offline ? 'offline' : 'failed' })
    return false
  }
}

onAuthStateChanged(auth, (user) => {
  if (!user) return setAccountState({ user: null, sync: 'off' })
  setAccountState({ user: { name: user.displayName ?? '', email: user.email ?? '', photo: user.photoURL ?? '' }, sync: 'saving' })
  void sync(true).then((ok) => {
    if (!ok || getProgress().name || !user.displayName) return
    setName(user.displayName)
    void sync(false)
  })
})
onProgress(() => {
  if (applying || closing || !auth.currentUser) return
  setAccountState({ sync: 'waiting' })
  timer ??= setTimeout(() => void sync(false), PAUSE)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (timer) void sync(false)
  } else if (Date.now() - checked > FRESH) void sync(true)
})
window.addEventListener('online', () => void sync(true))

const google = () => {
  const provider = new GoogleAuthProvider()
  // На общем компьютере не входим молча в чужой аккаунт.
  provider.setCustomParameters({ prompt: 'select_account' })
  return provider
}
/** Почему не вышло: closed — человек сам закрыл окно. */
export type Trouble = 'closed' | 'blocked' | 'network' | 'other'
function trouble(e: unknown): Trouble {
  const code = (e as { code?: string }).code ?? ''
  if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes(code)) return 'closed'
  if (code === 'auth/popup-blocked') return 'blocked'
  if (code === 'auth/network-request-failed' || code === 'unavailable' || !navigator.onLine) return 'network'
  console.warn(e)
  return 'other'
}

/** Звать прямо из нажатия: иначе браузер не откроет окно. */
export async function signIn(): Promise<Trouble | null> {
  try {
    await signInWithPopup(auth, google(), browserPopupRedirectResolver)
    return null
  } catch (e) {
    return trouble(e)
  }
}

export const syncNow = () => sync(true)

/** Выходит и убирает прогресс с устройства. Если он не сохранился в аккаунте, оставляет его здесь и возвращает false. */
export async function leave(): Promise<boolean> {
  const saved = await sync(false)
  closing = true
  try {
    await signOut(auth)
    if (saved) {
      localStorage.removeItem(LINK)
      apply(EMPTY)
    }
  } finally {
    closing = false
  }
  return saved
}

/** Удаляет аккаунт и всё, что в нём хранилось. Прогресс в этом браузере остаётся. */
export async function erase(): Promise<Trouble | null> {
  const user = auth.currentUser
  if (!user) return 'other'
  try {
    // Firebase удаляет только тех, кто вошёл недавно. Окно открываем сразу, пока браузер это разрешает.
    if (Date.now() - Date.parse(user.metadata.lastSignInTime ?? '0') > 3 * 60_000) await reauthenticateWithPopup(user, google(), browserPopupRedirectResolver)
    closing = true
    clearTimeout(timer)
    timer = undefined
    const drop = async () => {
      await deleteDoc(doc(db, 'users', user.uid))
      await deleteUser(user)
      localStorage.removeItem(LINK)
    }
    await (navigator.locks ? navigator.locks.request(LINK, drop) : drop())
    return null
  } catch (e) {
    return trouble(e)
  } finally {
    closing = false
  }
}
