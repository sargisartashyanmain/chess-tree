import { useLook } from './look'
import { holidayOf, type Holiday } from './seasons'

const LIGHTS: Record<Holiday, string[]> = { newyear: ['#e2483d', '#f2b632', '#4caf6d', '#3f8fd6'], chess: ['#f5efe0', '#2a2622'], halloween: ['#ef8424', '#7a4bb5'] }

/** Праздник сегодня, если человек не отключил оформление. */
export const useHoliday = () => (useLook().festive === 'on' ? holidayOf() : null)

/** Гирлянда под шапкой: не мешает нажимать и не читается диктором. */
export function Garland() {
  const day = useHoliday()
  if (!day) return null
  const colors = LIGHTS[day]
  return (
    <div className="garland" aria-hidden="true">
      <svg width="100%" height="22"><defs>
        <pattern id="garland" width={colors.length * 44} height="22" patternUnits="userSpaceOnUse">
          {colors.map((c, i) => (
            <g key={c} transform={`translate(${i * 44})`}>
              <path d="M0 1q22 11 44 0" fill="none" stroke="var(--seam)" strokeWidth="1.500" />
              {day === 'chess' ? <path d="M18 7h8v8h-8z" fill={c} stroke="var(--seam)" /> : <path className="bulb" d="M22 6c5 0 5 5 3.500 8L22 19l-3.500-5C17 11 17 6 22 6z" fill={c} style={{ animationDelay: `${i * -0.8}s` }} />}
            </g>
          ))}
        </pattern>
      </defs><rect width="100%" height="22" fill="url(#garland)" /></svg>
    </div>
  )
}

/** Наряд Ростка: колпак, корона или тыквенная шапка. */
export function Hat({ day }: { day: Holiday }) {
  const line = { stroke: '#4a2f1a', strokeWidth: 3, strokeLinejoin: 'round' as const }
  if (day === 'newyear') return <g transform="rotate(-8 106 44)"><path d="M78 50C80 26 100 4 132 8C146 10 150 22 146 32C140 24 132 24 128 30C130 38 131 44 131 50z" fill="#d8362f" {...line} /><path d="M72 46C84 40 126 40 138 46C143 49 142 58 136 59C120 54 90 54 74 59C68 58 67 49 72 46z" fill="#fff" {...line} /><circle cx="146" cy="33" r="9" fill="#fff" {...line} /></g>
  if (day === 'chess') return <g transform="rotate(-6 106 44)"><path d="M76 54L70 20L90 36L105 10L120 36L140 20L134 54z" fill="#f2b632" {...line} /><circle cx="105" cy="44" r="4" fill="#d8362f" /></g>
  return <g transform="rotate(-6 106 44)"><path d="M72 52C66 28 84 18 105 18S144 28 138 52z" fill="#ef8424" {...line} /><path d="M92 20C86 30 86 42 90 52M118 20C124 30 124 42 120 52M105 18V6l8-3" fill="none" {...line} /></g>
}
