import type { ReactNode } from 'react'
import type { Move } from 'chess.js'
import type { Side } from './state'

export type Mood = 'calm' | 'happy' | 'think' | 'sad'
type Who = 'tyoma' | 'liza' | 'marco' | 'vera' | 'arthur' | 'sofia' | 'machine' | 'coach'
/** Соперники по порядку уровней. */
export const FACES: Who[] = ['tyoma', 'liza', 'marco', 'vera', 'arthur', 'sofia', 'machine']

/** Глаза, брови и рот: общие для всех людей. */
function Face({ mood, brow, thick = 2.6, lips = '#8c3b32' }: { mood: Mood; brow: string; thick?: number; lips?: string }) {
  const brows = { calm: 'M36 39q5-3 10 0M54 39q5-3 10 0', happy: 'M36 37q5-4 10-1M54 36q5-3 10 1', think: 'M36 40q5-1 10 1M54 35q5-4 10-1', sad: 'M36 41q6-1 10-5M54 36q4 4 10 5' }[mood]
  const [dx, dy] = { calm: [0, 0], happy: [0, 0], think: [1.6, -1.8], sad: [0, 1.6] }[mood]
  return (
    <>
      <path d={brows} fill="none" stroke={brow} strokeWidth={thick} strokeLinecap="round" />
      {mood === 'happy' ? (
        <path d="M37 47q4-5 8 0M55 47q4-5 8 0" fill="none" stroke="#2a1d18" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        [41, 59].map((x) => <g key={x}><ellipse cx={x} cy="46" rx="4" ry="3.7" fill="#fff" /><circle cx={x + dx} cy={46 + dy} r="2.3" fill="#2a1d18" /></g>)
      )}
      <path d="M50 47l-2 7h3.500" fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round" />
      {mood === 'happy' ? <path d="M42 58h16c-1 7-5 9-8 9s-7-2-8-9z" fill="#5d1f1f" /> : <path d={{ calm: 'M44 60q6 3.500 12 0', think: 'M45 61q5-1 9-1.500', sad: 'M44 62.500q6-5 12 0' }[mood]} fill="none" stroke={lips} strokeWidth="2.500" strokeLinecap="round" />}
      {mood === 'happy' && <path d="M43.500 58h13l-.7 2.600h-11.600z" fill="#fff" />}
    </>
  )
}
const Head = ({ skin, neck }: { skin: string; neck?: string }) => (
  <>
    <path d="M42 62h16v16H42z" fill={neck ?? skin} />
    <path d="M42 68q8 7 16 0v-6H42z" fill="#000" fillOpacity="0.14" />
    <circle cx="29" cy="48" r="4.500" fill={skin} /><circle cx="71" cy="48" r="4.500" fill={skin} />
    <path d="M29 40c0-14 9-20 21-20s21 6 21 20c0 17-9 31-21 31S29 57 29 40z" fill={skin} />
  </>
)
const Body = ({ color }: { color: string }) => <path d="M12 104c0-20 14-27 30-29q8 6 16 0c16 2 30 9 30 29z" fill={color} />

const WHO: Record<Who, { back: string; draw: (mood: Mood) => ReactNode }> = {
  tyoma: {
    back: '#7fb7d8',
    draw: (m) => <>
      <Body color="#f0b429" /><path d="M34 76q16 14 32 0l3 6q-19 15-38 0z" fill="#d99a14" />
      <Head skin="#f8d3b4" />
      <g fill="#d98a5f" fillOpacity="0.7">{[[36, 53], [39, 55], [35, 56.500], [64, 53], [61, 55], [65, 56.500]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1" />)}</g>
      <path d="M27 42c-4-17 7-28 22-27 3-4 8-4 9-3-1 2-2 3-1 4 13 1 20 12 16 26-2-6-5-10-9-12-3 3-7 3-10 1-4 3-9 3-12 1-3 3-9 3-11 2-2 2-3 5-4 8z" fill="#d9622b" />
      <Face mood={m} brow="#b34d1f" />
    </>,
  },
  liza: {
    back: '#c9b4e4',
    draw: (m) => <>
      <circle cx="50" cy="13" r="10" fill="#6b4226" /><path d="M25 50c-3-22 8-34 25-34s28 12 25 34l-5 10H30z" fill="#6b4226" />
      <Body color="#7d5fa8" /><path d="M36 76q14 10 28 0v7q-14 9-28 0z" fill="#93b" fillOpacity="0.25" />
      <Head skin="#f3c9a8" />
      <path d="M29 41c1-14 9-21 21-21s20 7 21 21c-5-2-9-6-11-11-6 6-20 9-31 11z" fill="#7b4d2d" />
      <Face mood={m} brow="#5a3720" lips="#b04a4a" />
      <g fill="none" stroke="#2d2a3a" strokeWidth="1.900"><circle cx="41" cy="46" r="7" /><circle cx="59" cy="46" r="7" /><path d="M48 45q2-1.500 4 0M34 44l-5-1M66 44l5-1" /></g>
    </>,
  },
  marco: {
    back: '#e9a86b',
    draw: (m) => <>
      <Body color="#b3322e" /><path d="M38 74l12 12 12-12 5 3-17 20-17-20z" fill="#f4ead6" />
      <Head skin="#d99f72" />
      <path d="M30 50c0 14 9 21 20 21s20-7 20-21c-1 6-4 8-8 8-5-3-19-3-24 0-4 0-7-2-8-8z" fill="#3a241b" fillOpacity="0.42" />
      <g fill="#2a1a14">{[[31, 33, 8], [36, 24, 9], [46, 19, 9], [57, 19, 9], [66, 25, 8.500], [70, 34, 7], [50, 25, 8]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} />)}</g>
      <Face mood={m} brow="#2a1a14" thick={3.400} />
      <path d="M41 57.500q4.500-4 9-1.500 4.500-2.500 9 1.500-4.500 1.500-9 0-4.500 1.500-9 0z" fill="#2a1a14" />
    </>,
  },
  vera: {
    back: '#8c2f3f',
    draw: (m) => <>
      <path d="M22 84c-4-30-3-70 28-70s32 40 28 70z" fill="#1d1a26" />
      <Body color="#2c2a35" /><path d="M36 75l14 13 14-13 6 2-12 27H42L30 77z" fill="#17161d" /><path d="M43 79l7 9 7-9q-7 4-14 0z" fill="#f0c7a6" />
      <Head skin="#f0c7a6" />
      <path d="M28 52c-4-24 7-35 23-35 15 0 25 11 21 35-2-8-5-14-10-19-9 3-19 1-24-4-5 5-8 13-10 23z" fill="#1d1a26" />
      <path d="M39 27c-7 6-11 16-12 32-5-22 2-38 14-41z" fill="#d8354a" />
      <Face mood={m} brow="#1d1a26" thick={3.200} lips="#c21f3a" />
    </>,
  },
  arthur: {
    back: '#9db39a',
    draw: (m) => <>
      <Body color="#3d4a5c" /><path d="M39 75l11 11 11-11 3 1-9 28H45l-9-28z" fill="#f1efe8" /><path d="M47 86h6l3 18H44z" fill="#8a2b2b" />
      <Head skin="#eec3a0" />
      <path d="M29 45c0 20 8 33 21 33s21-13 21-33c-2 6-4 9-7 10-6-3-22-3-28 0-3-1-5-4-7-10z" fill="#c9c9c4" />
      <path d="M28 42c-2-17 8-26 23-26 14 0 23 9 21 26-2-5-4-8-6-10-9-2-20-1-27-5-5 3-9 8-11 15z" fill="#b7b8b4" />
      <Face mood={m} brow="#8f908c" thick={3.200} />
    </>,
  },
  sofia: {
    back: '#63a7a0',
    draw: (m) => <>
      <path d="M22 66c-3-32 6-51 28-51s31 19 28 51c-6 4-10 4-13 1H35c-3 3-7 3-13-1z" fill="#2b1d17" />
      <Body color="#17636a" /><path d="M41 76q9 7 18 0l-9 13z" fill="#a9714b" />
      <Head skin="#b67c54" />
      <path d="M28 48c-3-20 7-30 22-30s25 10 22 30c-1-7-4-11-6-14-12 1-24-2-31-6-3 4-6 11-7 20z" fill="#2b1d17" />
      <circle cx="29" cy="55" r="2.300" fill="#fff" /><circle cx="71" cy="55" r="2.300" fill="#fff" />
      <Face mood={m} brow="#2b1d17" lips="#7a2430" />
    </>,
  },
  machine: {
    back: '#39465c',
    draw: (m) => <>
      <path d="M14 104c0-16 12-24 26-26h20c14 2 26 10 26 26z" fill="#8795a8" /><path d="M42 68h16v12H42z" fill="#5d6a7d" />
      <path d="M50 8v12" stroke="#8795a8" strokeWidth="3" /><circle cx="50" cy="8" r="4" fill={{ calm: '#7fd6ff', happy: '#8ff0a4', think: '#ffd166', sad: '#ff8f7a' }[m]} />
      <rect x="20" y="38" width="7" height="16" rx="3" fill="#5d6a7d" /><rect x="73" y="38" width="7" height="16" rx="3" fill="#5d6a7d" />
      <rect x="26" y="20" width="48" height="50" rx="12" fill="#b9c4d2" /><rect x="31" y="31" width="38" height="29" rx="8" fill="#141c2b" />
      <g stroke={{ calm: '#7fd6ff', happy: '#8ff0a4', think: '#ffd166', sad: '#ff8f7a' }[m]} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d={{ calm: 'M41 40v5M59 40v5', happy: 'M38 44l3-4 3 4M56 44l3-4 3 4', think: 'M38 42h6M59 39v6', sad: 'M38 40l5 3M62 40l-5 3' }[m]} />
        <path d={{ calm: 'M43 53h14', happy: 'M42 50q8 7 16 0', think: 'M45 53h.1M50 53h.1M55 53h.1', sad: 'M42 55q8-6 16 0' }[m]} />
      </g>
    </>,
  },
  // Свой тренер: дедушка из шахматного клуба.
  coach: {
    back: '#d9b67f',
    draw: (m) => <>
      <Body color="#2f6b4f" /><path d="M39 75l11 10 11-10 2 5-13 13-13-13z" fill="#f1efe8" /><path d="M44 84l6 4 6-4v8l-6-4-6 4z" fill="#b3322e" />
      <Head skin="#f0c4a2" />
      <path d="M28 40v12c3-2 4-6 4-12zM72 40v12c-3-2-4-6-4-12z" fill="#eceae4" />
      <Face mood={m} brow="#e4e2dc" thick={3.600} />
      <path d="M36 59c3-5 10-6 14-3 4-3 11-2 14 3-4 0-6 2-9 2-2 0-4-1-5-2-1 1-3 2-5 2-3 0-5-2-9-2z" fill="#f4f2ec" />
      <path d="M25 34c1-14 12-21 26-21s25 8 24 20c-14-5-34-5-50 1z" fill="#4a5a3c" /><path d="M23 35c8-5 22-7 38-5l-2 5c-13-2-25-1-34 4-2 0-3-2-2-4z" fill="#37452c" />
    </>,
  },
}

/** Нарисованное лицо с настроением. Имя пишем рядом, поэтому картинка для диктора скрыта. */
export default function Portrait({ who, mood = 'calm' }: { who: Who; mood?: Mood }) {
  return (
    <svg className={`portrait is-${mood}`} viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill={WHO[who].back} />
      <g className="portrait-body">{WHO[who].draw(mood)}</g>
    </svg>
  )
}

/** Настроение соперника видно по доске: взял фигуру — рад, потерял — огорчён. Подсказок движка здесь нет. */
export function moodOf(trail: Move[], side: Side, thinking: boolean, result?: 'win' | 'loss' | 'draw'): Mood {
  if (result) return result === 'win' ? 'sad' : result === 'loss' ? 'happy' : 'calm'
  const worth = (m?: Move) => ({ p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 })[m?.captured ?? 'k']
  const last = trail.at(-1)
  if (!last) return 'calm'
  if (thinking) return worth(last) >= 3 && worth(last) > worth(trail.at(-2)) ? 'sad' : 'think'
  if (last.color === side) return 'calm'
  const gain = worth(last) - worth(trail.at(-2))
  return gain >= 1 || /[+#]/.test(last.san) ? 'happy' : gain <= -3 ? 'sad' : 'calm'
}
