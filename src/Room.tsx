import type { ReactNode } from 'react'
import Portrait, { FACES, type Mood } from './Portrait'

const Shelf = ({ x, y, w, books }: { x: number; y: number; w: number; books: string[] }) => <>{books.map((c, i) => <path key={i} d={`M${x + 3 + i * 8} ${y}v-${15 + ((i * 7) % 6)}h7v${15 + ((i * 7) % 6)}z`} fill={c} />)}<path d={`M${x} ${y}h${w}v4H${x}z`} fill="#5a3a22" /></>
const BOOKS = ['#a8323a', '#2f6690', '#d9a13b', '#3f7d54', '#7d5fa8', '#c9693a', '#35586b']

/** Комната каждого соперника: по ней видно, кто перед вами. Порядок — как у уровней. */
const ROOMS: ReactNode[] = [
  // Тёма: детская.
  <><path d="M0 0h360v96H0z" fill="#bfe3f2" /><path d="M0 74h360v22H0z" fill="#e2b77a" /><g fill="#fff"><path d="M130 30c0-9 12-11 15-4 4-8 18-6 18 3 10 0 10 10 1 10h-34c-8 0-7-9 0-9z" /></g><path d="M226 14h44v36h-44z" fill="#fdf6e3" stroke="#d9622b" strokeWidth="3" /><path d="M234 42l10-14 8 9 5-5 7 10z" fill="#6fb55b" /><circle cx="260" cy="23" r="4" fill="#f0b429" />
    {[['#d9622b', 290, 58], ['#2f8fbd', 308, 58], ['#f0b429', 299, 40]].map(([c, x, y]) => <path key={x} d={`M${x} ${y}h17v17h-17z`} fill={c as string} stroke="#0003" strokeWidth="2" />)}<circle cx="186" cy="70" r="12" fill="#c8394b" /><path d="M174 70q12-8 24 0" stroke="#fff" strokeWidth="3" fill="none" /></>,
  // Лиза: окно, цветы и кошка.
  <><path d="M0 0h360v96H0z" fill="#e6dcf3" /><path d="M0 78h360v18H0z" fill="#b893d6" /><path d="M168 8h80v58h-80z" fill="#bfe3f2" stroke="#fff" strokeWidth="5" /><path d="M208 8v58M168 36h80" stroke="#fff" strokeWidth="4" /><path d="M158 66h100v7H158z" fill="#fff" /><path d="M150 4h20c0 24-6 44-20 58zM266 4h-20c0 24 6 44 20 58z" fill="#8f6cc0" />
    <path d="M222 66c-2-14 2-20 8-22l1-8 5 5h6l5-5 1 9c5 5 4 14 2 21z" fill="#3a3340" /><path d="M248 62q14 0 10-14" stroke="#3a3340" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M300 78l-4-22h28l-4 22z" fill="#c9693a" /><path d="M310 56c-16-4-18-18-14-28 10 6 14 16 14 28zM310 56c0-16 6-26 18-30 2 14-6 26-18 30z" fill="#4c9450" /></>,
  // Марко: кофейня.
  <><path d="M0 0h360v96H0z" fill="#7a3f22" /><path d="M0 76h360v20H0z" fill="#4c2411" /><path d="M130 0h210v14q-10 12-21 0t-21 0-21 0-21 0-21 0-21 0-21 0-21 0-21 0-21 0z" fill="#e2b04a" /><path d="M150 26h80v34h-80z" fill="#26392e" stroke="#c89a5a" strokeWidth="3" /><path d="M160 38h40M160 47h54" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.500" strokeLinecap="round" />
    <path d="M262 76V60h30v8a10 10 0 0 1-10 8zM292 62h6a5 5 0 0 1 0 9h-6" fill="#fff" stroke="#fff" strokeWidth="2" /><path d="M270 54q-4-6 0-11M280 54q-4-6 0-11" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.500" fill="none" strokeLinecap="round" /><path d="M324 18v18" stroke="#2a130a" strokeWidth="2" /><path d="M310 46a14 12 0 0 1 28 0z" fill="#ffcf6b" /></>,
  // Вера: зал для фехтования.
  <><path d="M0 0h360v96H0z" fill="#4a1622" /><path d="M0 78h360v18H0z" fill="#2a0b13" /><path d="M150 0h22v78h-22zM318 0h22v78h-22z" fill="#6a2233" /><path d="M222 20h46v24c0 14-12 22-23 26-11-4-23-12-23-26z" fill="#c9a13b" stroke="#f3dc93" strokeWidth="2.500" /><path d="M245 28v32M230 42h30" stroke="#4a1622" strokeWidth="4" />
    <path d="M196 10l98 66M294 10l-98 66" stroke="#dfe5ea" strokeWidth="3.500" strokeLinecap="round" /><path d="M204 62l-12 8M286 62l12 8" stroke="#c9a13b" strokeWidth="6" strokeLinecap="round" /></>,
  // Артур: библиотека.
  <><path d="M0 0h360v96H0z" fill="#3b2a1c" /><path d="M0 80h360v16H0z" fill="#24170d" /><Shelf x={140} y={26} w={92} books={[...BOOKS, '#a8323a', '#2f6690', '#d9a13b']} /><Shelf x={140} y={54} w={92} books={[...BOOKS].reverse().concat('#3f7d54', '#d9a13b', '#a8323a')} /><Shelf x={140} y={80} w={92} books={['#35586b', ...BOOKS, '#c9693a', '#7d5fa8']} />
    <path d="M262 80V22l16-14 16 14v58z" fill="#6b4528" /><circle cx="278" cy="32" r="10" fill="#f6ead0" /><path d="M278 26v6l4 3" stroke="#3b2a1c" strokeWidth="2" fill="none" /><path d="M278 48v16" stroke="#e9b93a" strokeWidth="2" /><circle cx="278" cy="66" r="5" fill="#e9b93a" /><path d="M318 80V52M308 52l5-16h10l5 16z" stroke="#e9b93a" strokeWidth="2.500" fill="#ffe08a" /></>,
  // София: кабинет с глобусом и схемами.
  <><path d="M0 0h360v96H0z" fill="#1f3d4d" /><path d="M0 78h360v18H0z" fill="#12262f" /><path d="M146 12h70v50h-70z" fill="#f3ead2" /><g fill="#1f3d4d">{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${152 + (i % 4) * 15 + (Math.floor(i / 4) % 2) * 7.5} ${17 + Math.floor(i / 4) * 13}h7.500v13h-7.500z`} fillOpacity="0.75" />)}</g><path d="M202 24l-24 26" stroke="#c8394b" strokeWidth="3" strokeLinecap="round" />
    <circle cx="256" cy="44" r="20" fill="#4a9ac0" /><path d="M244 32c8-4 14 0 12 6s-10 4-12 10-8-6 0-16zM262 50c6-4 10-2 10 2s-6 8-9 8-4-8-1-10z" fill="#7cc27a" /><path d="M240 20a30 30 0 1 0 38 42M256 70v8M242 78h28" stroke="#e9b93a" strokeWidth="3.500" fill="none" /><path d="M300 78h44v-6h-44zM304 72h36v-6h-36zM300 66h40v-6h-40z" fill="#a8323a" /><path d="M304 72h36v-6h-36z" fill="#d9a13b" /></>,
  // Машина: серверная.
  <><path d="M0 0h360v96H0z" fill="#0b1320" /><path d="M0 82h360v14H0z" fill="#070c15" />{[140, 194, 248, 302].map((x, k) => <g key={x}><path d={`M${x} 8h44v74h-44z`} fill="#1b2a40" stroke="#31496b" strokeWidth="2" />{[0, 1, 2, 3, 4].map((i) => <g key={i}><path d={`M${x + 5} ${15 + i * 13}h34v8h-34z`} fill="#0e1828" /><circle className="blink" style={{ animationDelay: `${((k * 5 + i * 3) % 7) * -0.4}s` }} cx={x + 11} cy={19 + i * 13} r="2" fill={(k + i) % 3 ? '#4be39a' : '#ff6a5e'} /><path d={`M${x + 18} ${19 + i * 13}h${10 + ((k * 7 + i * 5) % 9)}`} stroke="#3f8fd6" strokeWidth="2" /></g>)}</g>)}</>,
]

export default function Room({ level, mood, thinking = false }: { level: number; mood: Mood; thinking?: boolean }) {
  return (
    <div className="room">
      <svg viewBox="0 0 360 96" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">{ROOMS[level - 1]}</svg>
      <span className={`rival-face${thinking ? ' is-thinking' : ''}`}><Portrait who={FACES[level - 1]} mood={mood} /></span>
    </div>
  )
}
