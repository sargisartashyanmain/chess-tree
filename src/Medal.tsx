import { useId } from 'react'
import { PATHS, type IconName } from './Icon'

export type Tier = 'bronze' | 'silver' | 'gold'
const METAL: Record<Tier | 'none', [string, string, string, string]> = {
  gold: ['#fff2b8', '#e9b93a', '#8f5f0c', '#5f3d04'],
  silver: ['#ffffff', '#bcc6cf', '#66727d', '#3b454e'],
  bronze: ['#ffd9b8', '#c9804a', '#6f3c17', '#47230a'],
  none: ['var(--cloth-3)', 'var(--cloth-3)', 'var(--cloth-3)', 'var(--seam)'],
}
const RIBBON = { gold: '#a8323a', silver: '#2f6690', bronze: '#3f7d54', none: 'var(--cloth-3)' }

/** Медаль с выпуклым рисунком. Ещё не полученную видно силуэтом. */
export default function Medal({ icon, tier, got }: { icon: IconName; tier: Tier; got: boolean }) {
  const id = useId()
  const kind = got ? tier : 'none'
  const [light, mid, dark, ink] = METAL[kind]
  return (
    <svg className={`medal${got ? ' is-got' : ''}`} viewBox="0 0 64 80" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={light} /><stop offset="0.5" stopColor={mid} /><stop offset="1" stopColor={dark} /></linearGradient>
        <linearGradient id={`${id}b`} x1="1" y1="1" x2="0" y2="0"><stop offset="0" stopColor={light} /><stop offset="0.6" stopColor={mid} /><stop offset="1" stopColor={dark} /></linearGradient>
        <clipPath id={`${id}c`}><circle cx="32" cy="50" r="28" /></clipPath>
      </defs>
      <path d="M14 0h14l10 26-14 6zM50 0H36L26 26l14 6z" fill={RIBBON[kind]} /><path d="M19 0h4l10 27-4 2zM45 0h-4L31 27l4 2z" fill="#fff" fillOpacity={got ? 0.45 : 0} />
      <circle cx="32" cy="50" r="28" fill={`url(#${id}a)`} /><circle cx="32" cy="50" r="22.500" fill={`url(#${id}b)`} />
      <g fill="none" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" transform="translate(17 35) scale(1.25)">
        {got && <path d={PATHS[icon]} stroke={light} transform="translate(.7 .9)" />}
        <path d={PATHS[icon]} stroke={ink} />
      </g>
      {got && <g clipPath={`url(#${id}c)`}><path className="medal-shine" d="M-30 90L10 10h14l-40 80z" fill="#fff" fillOpacity="0.55" /></g>}
    </svg>
  )
}
