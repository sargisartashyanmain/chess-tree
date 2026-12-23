import type { Phase, Season } from './seasons'

const AIR: Record<Phase, [string, string]> = { morning: ['#f7c9a0', '#bfe0ea'], day: ['#6fb8e6', '#d3eefa'], evening: ['#4d3b78', '#f0956a'], night: ['#0c1534', '#2c4070'] }
const HILLS: Record<Season, [string, string]> = { winter: ['#c7d9e6', '#eef5f9'], spring: ['#7fb765', '#9ccf74'], summer: ['#5d9b4f', '#7bb65c'], autumn: ['#b98238', '#d6a24a'] }

/** Небо над садом: солнце и луна по часам, холмы и осадки по времени года. */
export default function Sky({ phase, season }: { phase: Phase; season: Season }) {
  const dark = phase === 'night'
  const [far, near] = HILLS[season]
  const bits = Array.from({ length: 26 }, (_, i) => [(i * 73) % 800, (i * 47) % 150, 1 + (i % 3)])
  return (
    <svg className="sky" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={AIR[phase][0]} /><stop offset="1" stopColor={AIR[phase][1]} /></linearGradient></defs>
      <path d="M0 0h800v200H0z" fill="url(#air)" />
      {dark && bits.map(([x, y, r]) => <circle key={x} cx={x} cy={y * 0.8} r={r * 0.6} fill="#fff" fillOpacity="0.85" />)}
      {dark ? <path d="M610 34a30 30 0 1 0 24 44a25 25 0 0 1-24-44z" fill="#f7eec6" /> : <circle cx={{ morning: 560, day: 610, evening: 520 }[phase as 'day']} cy={{ morning: 104, day: 48, evening: 122 }[phase as 'day']} r="28" fill={phase === 'evening' ? '#ffd07a' : '#ffe58a'} />}
      <g className="clouds" fill="#fff" fillOpacity={dark ? 0.14 : 0.8}><path d="M90 66c0-16 22-20 28-8 8-14 34-10 34 6 18 0 18 18 2 18H86c-14 0-12-16 4-16z" /><path d="M360 44c0-12 18-16 24-6 6-10 26-8 26 4 14 0 14 14 2 14h-54c-12 0-10-12 2-12z" /></g>
      <path d="M0 160C120 110 220 120 330 150S600 100 800 146V200H0z" fill={far} /><path d="M0 178C160 146 300 176 440 172S700 150 800 172V200H0z" fill={near} />
      {dark && <path d="M0 0h800v200H0z" fill="#0c1534" fillOpacity="0.38" />}
      {season === 'winter' && <g className="falling" fill="#fff">{bits.map(([x, y, r], i) => <circle key={x} cx={x} cy={y} r={r + 0.8} style={{ animationDelay: `${-i * 0.7}s` }} />)}</g>}
      {season === 'autumn' && <g className="falling" fill="#d9772b">{bits.filter((_, i) => i % 2).map(([x, y], i) => <path key={x} d={`M${x} ${y}q6-7 12 0q-6 7-12 0z`} style={{ animationDelay: `${-i * 1.1}s` }} />)}</g>}
    </svg>
  )
}
