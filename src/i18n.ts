/** Ключ перевода — сам русский текст. Язык выбирается один раз при загрузке страницы. */
export const LANGS = { ru: 'Русский', en: 'English', es: 'Español' } as const
export type Lang = keyof typeof LANGS

const KEY = 'chess-lang'

function detect(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && saved in LANGS) return saved as Lang
  } catch {
    // Хранилище недоступно: берём язык браузера.
  }
  const wanted = typeof navigator === 'undefined' ? ['ru'] : navigator.languages ?? []
  return (wanted.map((l) => l.slice(0, 2)).find((l) => l in LANGS) as Lang) ?? 'en'
}

export let lang: Lang = 'ru'
let dict: Record<string, string> = {}

export function useDictionary(next: Lang, words: Record<string, string>) {
  lang = next
  dict = words
}

export async function loadLanguage() {
  const next = detect()
  const words = next === 'en' ? (await import('./i18n/en.json')).default : next === 'es' ? (await import('./i18n/es.json')).default : {}
  useDictionary(next, words)
  document.documentElement.lang = next
}

export function setLanguage(next: Lang) {
  localStorage.setItem(KEY, next)
  location.reload()
}

/** Переводит текст и подставляет значения вместо {имя}. */
export function t(ru: string, vars: Record<string, string | number> = {}): string {
  return (dict[ru] ?? ru).replace(/\{(\w+)\}/g, (all, name) => String(vars[name] ?? all))
}
