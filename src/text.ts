import { lang, t } from './i18n'

/** Формы даются по-русски; в других языках хватает первой и последней. */
export function plural(n: number, one: string, few: string, many: string) {
  if (lang !== 'ru') return t(n === 1 ? one : many)
  const d = n % 10
  const h = n % 100
  if (d === 1 && h !== 11) return one
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many
}

/** Неразрывные пробелы после коротких слов и перед тире, чтобы они не висели в конце строки. */
export const nb = (text: string) =>
  text.replace(/(^|[\s(«])([а-яёА-ЯЁ]{1,2}) (?=\S)/g, '$1$2\u00a0').replace(/ —/g, '\u00a0—')
