import { QUALITY, type Quality } from './quality'

/** Рисунки в круге 24×24. Белые, круг красит CSS по названию качества. */
const bang = (x: number) => `M${x - 1.5} 5.5h3l-.5 8h-2zM${x - 1.4} 15.500h2.800v2.800h-2.800z`
const ask = (x: number) => ({ line: `M${x - 2.6} 8.900a2.700 2.700 0 1 1 4.100 2.300c-1 .6-1.400 1.100-1.400 2.300`, dot: `M${x - 1.300} 15.500h2.700v2.700h-2.700z` })
const DRAWING: Record<Quality, { fill?: string; line?: string }> = {
  brilliant: { fill: bang(8.6) + bang(15.4) },
  great: { fill: bang(12) },
  best: { fill: 'M12 4.800l2.200 4.700 5.100.6-3.800 3.500 1 5.100-4.500-2.500-4.500 2.500 1-5.100-3.800-3.500 5.100-.6z' },
  excellent: { fill: 'M5.500 11h2.600v7H5.500zM9.200 11l2.700-5.600c1.500 0 2.100 1 1.800 2.500L13.300 10h4.200c1 0 1.500.8 1.300 1.700l-1.200 5c-.2.8-.8 1.300-1.600 1.300H9.200z' },
  good: { line: 'M6.800 12.400l3.700 3.700 6.900-7.600' },
  book: { fill: 'M5 7.200c2.300-.9 4.600-.7 6.400.6v10c-1.800-1.200-4.100-1.400-6.400-.6zM19 7.200c-2.300-.9-4.600-.7-6.400.6v10c1.800-1.200 4.100-1.400 6.400-.6z' },
  inaccuracy: { fill: ask(8.700).dot + bang(16), line: ask(8.700).line },
  mistake: { fill: ask(12).dot, line: ask(12).line },
  miss: { line: 'M8 8l8 8M16 8l-8 8' },
  blunder: { fill: ask(8.300).dot + ask(15.700).dot, line: ask(8.300).line + ask(15.700).line },
}

/** Значок качества хода. Без подписи рядом его название читает программа экранного доступа. */
export default function Badge({ quality, silent = false }: { quality: Quality; silent?: boolean }) {
  const { fill, line } = DRAWING[quality]
  const name = QUALITY[quality].name
  return (
    <svg className={`badge is-${quality}`} viewBox="0 0 24 24" role={silent ? undefined : 'img'} aria-hidden={silent || undefined} aria-label={silent ? undefined : name}>
      {!silent && <title>{name}</title>}
      <circle cx="12" cy="12" r="12" />
      {fill && <path className="fill" d={fill} />}
      {line && <path className="line" d={line} />}
    </svg>
  )
}
