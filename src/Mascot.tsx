import type { ReactNode } from 'react'
import { Hat } from './Festive'
import type { Holiday } from './seasons'

export type Feeling = 'calm' | 'happy' | 'think' | 'sad' | 'sleep' | 'wow'
/** 1 — жеребёнок с ростком, 2 — густая грива, 3 — цветы, 4 — крона с плодами. */
export type Growth = 1 | 2 | 3 | 4

const COAT = '#f3deb3'
const SHADE = '#dcbb82'
const LINE = '#4a2f1a'

const HEAD = 'M66 166C58 140 54 112 64 86C71 62 88 46 110 46C126 46 136 54 143 65C150 76 160 80 169 88C179 97 178 116 166 124C154 131 140 128 130 122C126 136 134 150 138 166z'

/** Лист: основание в точке, растёт вверх, потом поворачивается. */
const Leaf = ({ x, y, turn, size = 1, color }: { x: number; y: number; turn: number; size?: number; color: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
    <path d="M0 0C-15 -8 -14 -27 0 -38C14 -27 15 -8 0 0z" fill={color} stroke={LINE} strokeWidth={2.6 / size} strokeLinejoin="round" />
    <path d="M0 -5V-27" stroke={LINE} strokeOpacity="0.35" strokeWidth={2 / size} strokeLinecap="round" />
  </g>
)
const Flower = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-6.500" rx="5" ry="6" transform={`rotate(${a})`} fill="#fff" stroke={LINE} strokeWidth="1.800" />)}
    <circle r="4" fill="#f2b632" stroke={LINE} strokeWidth="1.600" />
  </g>
)

// Грива идёт от чёлки вниз по спине: [x, y, поворот, размер].
const MANE: [number, number, number, number][] = [
  [72, 150, -112, 0.85], [66, 130, -104, 0.95], [64, 108, -94, 1], [67, 86, -78, 1], [76, 66, -58, 1], [90, 52, -34, 0.95],
]

function Face({ feeling, tear }: { feeling: Feeling; tear: boolean }) {
  const line = { fill: 'none', stroke: LINE, strokeWidth: 3.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const [dx, dy] = ({ calm: [2, 0], think: [3, -5], sad: [0, 4], wow: [1, 0] } as Record<string, number[]>)[feeling] ?? [0, 0]
  const big = feeling === 'wow' ? 1.18 : 1
  let eye: ReactNode
  if (feeling === 'happy') eye = <path d="M105 82q11 -14 22 0" {...line} strokeWidth="4" />
  else if (feeling === 'sleep') eye = <path d="M105 80q11 9 22 0" {...line} strokeWidth="4" />
  else eye = (
    <g className="mascot-eye">
      <ellipse cx="116" cy="79" rx={12 * big} ry={14 * big} fill="#fff" stroke={LINE} strokeWidth="2.600" />
      <ellipse cx={116 + dx} cy={80 + dy} rx={feeling === 'wow' ? 6 : 7.5} ry={feeling === 'wow' ? 7 : 9} fill="#2b1a10" />
      <circle cx={119 + dx} cy={76 + dy} r="2.800" fill="#fff" />
    </g>
  )
  const brow = { think: 'M104 58q9 -8 20 -2', sad: 'M102 64q11 -1 18 -9', wow: 'M106 54q10 -7 20 0' }[feeling as string]
  const mouth = { calm: 'M144 117q9 5 17 -1', think: 'M146 118l13 -2', sad: 'M144 121q8 -8 16 -4', sleep: 'M147 117q6 3 11 0' }[feeling as string]
  return (
    <>
      <ellipse cx="105" cy="101" rx="9" ry="6" fill="#ee8d6d" fillOpacity={feeling === 'sad' ? 0.25 : 0.6} />
      {eye}
      {brow && <path d={brow} {...line} />}
      <ellipse cx="164" cy="98" rx="2.600" ry="3.600" fill={LINE} transform="rotate(-20 164 98)" />
      {mouth && <path d={mouth} {...line} strokeWidth="3" />}
      {feeling === 'happy' && <path d="M139 112q13 4 25 -1c0 12 -7 17 -14 17s-11 -7 -11 -16z" fill="#7a2a26" stroke={LINE} strokeWidth="2.600" strokeLinejoin="round" />}
      {feeling === 'happy' && <path d="M144 124q7 -5 13 0q-6 5 -13 0z" fill="#ee8d6d" />}
      {feeling === 'wow' && <ellipse cx="153" cy="118" rx="5" ry="6" fill="#7a2a26" stroke={LINE} strokeWidth="2.400" />}
      {tear && <path d="M126 97q-6 8 0 11q6 -3 0 -11z" fill="#7cc4ea" stroke={LINE} strokeWidth="1.800" />}
    </>
  )
}

/** Росток — конь с листьями вместо гривы. Растёт вместе с тем, кто занимается. */
export default function Mascot({ feeling = 'calm', growth = 1, autumn = false, holiday = null }: { feeling?: Feeling; growth?: Growth; autumn?: boolean; holiday?: Holiday | null }) {
  const [a, b, c] = autumn ? ['#e0b13c', '#d08a35', '#eccb66'] : ['#6fb55b', '#4c9450', '#9ad06f']
  const droop = feeling === 'sad' || feeling === 'sleep' ? 22 : 0
  const small = growth === 1
  const lean = { calm: 0, happy: -4, think: -3, sad: 5, sleep: 7, wow: -6 }[feeling]
  return (
    <svg className={`mascot is-${feeling}`} viewBox="0 0 200 200" aria-hidden="true">
      <ellipse cx="102" cy="191" rx="54" ry="6" fill="#000" fillOpacity="0.18" />
      <g transform={small ? 'translate(16 31) scale(.84)' : undefined}>
        <g className="mascot-body"><g transform={`rotate(${lean} 100 170)`}>
          {growth === 4 && (
            <g stroke={LINE} strokeWidth="2.800">
              <path d="M52 72C32 70 28 48 44 40C42 22 64 12 76 20C86 4 114 4 122 18C140 14 152 32 142 44C150 56 136 66 126 60L70 82C62 84 54 80 52 72z" fill={b} strokeLinejoin="round" />
              <path d="M56 46q8 -9 17 -4M88 26q9 -8 18 -1M118 36q7 -5 13 0" fill="none" stroke={c} strokeLinecap="round" strokeWidth="4" />
            </g>
          )}
          {/* Дальнее ухо */}
          <path d="M112 50C112 36 118 27 127 24C131 35 129 47 122 55z" fill={SHADE} stroke={LINE} strokeWidth="3" strokeLinejoin="round" />
          {/* Грива позади шеи */}
          {MANE.slice(small ? 2 : 0).map(([x, y, turn, size], i) => <Leaf key={i} x={x} y={y} turn={turn - droop * 0.6} size={size * (small ? 0.72 : growth === 2 ? 1 : 1.12)} color={[b, a][i % 2]} />)}
          {/* Шея и голова */}
          <path d={HEAD} fill={COAT} />
          <path d="M130 122C124 121 119 118 115 113C117 132 122 150 126 164L138 165C134 150 126 136 130 122z" fill={SHADE} />
          <path d="M152 78C163 82 177 90 176 106C174 124 154 130 138 125C146 112 154 96 152 78z" fill="#fff" fillOpacity="0.45" />
          <path d={HEAD} fill="none" stroke={LINE} strokeWidth="3.600" strokeLinejoin="round" />
          {/* Ближнее ухо */}
          <path d="M88 56C80 42 82 30 90 22C100 28 106 40 104 52z" fill={COAT} stroke={LINE} strokeWidth="3.400" strokeLinejoin="round" />
          <path d="M92 48C88 41 88 35 91 31C96 35 98 42 98 47z" fill="#ee8d6d" fillOpacity="0.55" />
          <Face feeling={feeling} tear={autumn && feeling === 'sad'} />
          {/* Чёлка поверх головы */}
          {!small && <><Leaf x={84} y={62} turn={-100 - droop} size={0.8} color={c} /><Leaf x={80} y={84} turn={-128 - droop * 0.5} size={0.85} color={a} /><Leaf x={74} y={108} turn={-140} size={0.8} color={c} /><Leaf x={74} y={131} turn={-140} size={0.72} color={b} /></>}
          {growth < 4 && !holiday && (
            <g transform={`rotate(${droop * 1.6} 106 48)`}><g className="mascot-sprout">
              <path d="M106 49C106 38 107 32 109 26" fill="none" stroke={LINE} strokeWidth="6.500" strokeLinecap="round" /><path d="M106 49C106 38 107 32 109 26" fill="none" stroke={b} strokeWidth="3" strokeLinecap="round" />
              <Leaf x={109} y={27} turn={-48} size={0.72} color={c} /><Leaf x={109} y={27} turn={44} size={0.82} color={a} />
            </g></g>
          )}
          {growth === 3 && <><Flower x={76} y={70} /><Flower x={60} y={101} size={0.85} /><Flower x={62} y={139} size={0.95} /></>}
          {growth === 4 && <><Flower x={64} y={104} size={0.9} /><Flower x={64} y={140} size={0.9} />{[[56, 52], [104, 17], [137, 38]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="7" fill="#e2483d" stroke={LINE} strokeWidth="2.400" /><path d={`M${x - 3} ${y - 2}q1 -2 3 -2`} stroke="#fff" strokeWidth="1.800" strokeLinecap="round" fill="none" /></g>)}</>}
          {holiday && <Hat day={holiday} />}
        </g></g>
        {/* Подставка: он всё-таки шахматная фигура */}
        <path d="M60 162H143C149 162 151 168 147 172H56C52 168 54 162 60 162z" fill={SHADE} stroke={LINE} strokeWidth="3.400" strokeLinejoin="round" />
        <path d="M50 172H153C161 176 162 190 155 190H48C41 190 42 176 50 172z" fill={COAT} stroke={LINE} strokeWidth="3.400" strokeLinejoin="round" />
        <path d="M54 183H149" stroke={SHADE} strokeWidth="4" strokeLinecap="round" />
      </g>
      {feeling === 'sleep' && <g className="mascot-z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M166 58h11l-11 13h11" /><path d="M178 28h15l-15 17h15" /></g>}
      {feeling === 'wow' && <g stroke="#f2b632" strokeWidth="5" strokeLinecap="round"><path d="M160 48l10 -12M174 64l14 -6M146 36l3 -14" /></g>}
      {feeling === 'think' && <g fill="currentColor"><circle cx="156" cy="54" r="4" /><circle cx="168" cy="40" r="5.500" /><circle cx="184" cy="22" r="8" /></g>}
    </svg>
  )
}
