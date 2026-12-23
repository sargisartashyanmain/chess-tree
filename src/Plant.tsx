import type { Ripe } from './collection'

const BARK = '#6b4528'
/** Дерево, цветок или куст. Форма зависит от номера, чтобы соседи не были близнецами. */
export default function Plant({ kind, ripe, hue, seed }: { kind: 'tree' | 'flower' | 'bush'; ripe: Ripe; hue: number; seed: number }) {
  const leaf = `hsl(${100 + ((seed * 17) % 40)} 42% ${40 + (seed % 3) * 4}%)`
  const shade = `hsl(${100 + ((seed * 17) % 40)} 45% 28%)`
  const bloom = `hsl(${hue} 72% 62%)`
  return (
    <svg className="plant" viewBox="0 0 100 120" aria-hidden="true">
      <ellipse cx="50" cy="112" rx="30" ry="6" fill="#4b3220" />
      <ellipse cx="50" cy="110.500" rx="22" ry="3.500" fill="#6a4a30" />
      {ripe === 0 && <path d="M50 111V97M50 97h13v8H50" fill="#ecd9b4" stroke={BARK} strokeWidth="2" strokeLinejoin="round" />}
      {ripe === 1 && <g stroke={shade} strokeWidth="2" strokeLinejoin="round"><path d="M50 111V90" fill="none" strokeWidth="3.500" strokeLinecap="round" /><path d="M50 93C38 93 33 86 33 78C43 78 50 84 50 93zM50 90C50 80 57 74 67 74C67 84 60 90 50 90z" fill={leaf} /></g>}
      {ripe > 1 && <g className="plant-sway">
        {kind === 'tree' && (seed % 3 === 0 ? (
          <><path d="M46 111V88h8v23z" fill={BARK} /><path d={ripe === 2 ? 'M50 38L74 72H64L78 94H22L36 72H26z' : 'M50 10L74 46H64L80 70H68L84 96H16L32 70H20L36 46H26z'} fill={leaf} stroke={shade} strokeWidth="2.500" strokeLinejoin="round" /></>
        ) : (
          <><path d="M46 111C47 96 46 86 42 76L50 82L58 74C54 86 53 96 54 111z" fill={BARK} />{ripe === 2 ? <g fill={leaf} stroke={shade} strokeWidth="2.500"><circle cx="50" cy="60" r="22" /></g> : <path d="M26 74C10 72 10 50 24 46C22 26 44 14 56 24C74 16 90 34 82 50C92 62 80 78 66 74C56 82 38 82 26 74z" fill={leaf} stroke={shade} strokeWidth="2.500" strokeLinejoin="round" />}<path d="M36 50q6-9 15-7M52 62q8 3 14-4" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" /></>
        ))}
        {kind === 'flower' && <><path d={ripe === 2 ? 'M50 111V74' : 'M50 111V52'} stroke={shade} strokeWidth="4" strokeLinecap="round" /><path d="M50 102C36 102 30 94 29 86C41 86 49 92 50 102zM50 96C52 84 60 80 70 80C70 90 62 97 50 96z" fill={leaf} stroke={shade} strokeWidth="2" />{ripe === 2 ? <path d="M42 78C38 66 44 58 50 54C56 58 62 66 58 78z" fill={bloom} stroke={shade} strokeWidth="2" /> : <g transform="translate(50 44)">{Array.from({ length: 5 + (seed % 4) }, (_, i, n = 5 + (seed % 4)) => <ellipse key={i} cx="0" cy="-15" rx={seed % 2 ? 7 : 9} ry="13" transform={`rotate(${(360 / n) * i})`} fill={bloom} stroke={`hsl(${hue} 50% 38%)`} strokeWidth="1.500" />)}<circle r="8" fill="#f6cf52" stroke="#a8761a" strokeWidth="1.500" /></g>}</>}
        {kind === 'bush' && <path d={ripe === 2 ? 'M28 110C18 98 28 84 40 88C42 76 60 76 62 88C74 84 82 98 72 110z' : 'M18 110C4 96 16 76 32 80C32 62 58 56 64 72C82 68 96 92 82 110z'} fill={leaf} stroke={shade} strokeWidth="2.500" strokeLinejoin="round" />}
        {ripe === 3 && kind !== 'flower' && [[36, 60], [62, 50], [50, 72], [48, 36], [68, 66]].map(([x, y], i) => <circle key={i} cx={kind === 'bush' ? x * 1.1 - 6 : x} cy={kind === 'bush' ? 70 + y * 0.45 : y} r={kind === 'bush' ? 4.500 : 5.500} fill={bloom} stroke="#fff" strokeOpacity="0.65" strokeWidth="1.500" />)}
      </g>}
    </svg>
  )
}
