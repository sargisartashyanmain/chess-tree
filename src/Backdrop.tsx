import type { ReactNode } from 'react'
import type { Classic } from './classics'

const Windows = ({ at, color = '#ffd98a' }: { at: [number, number][]; color?: string }) => <>{at.map(([x, y]) => <path key={`${x} ${y}`} d={`M${x} ${y}h6v9h-6z`} fill={color} />)}</>
const DRAW: Record<Classic['id'], ReactNode> = {
  // Ложа и занавес парижской оперы.
  opera: <>
    <path d="M0 0h320v120H0z" fill="#3a0d14" /><path d="M60 14h200v86H60z" fill="#f0c67a" /><path d="M60 14h200v86H60z" fill="#8c3a22" fillOpacity="0.45" />
    <path d="M160 40a24 24 0 0 1 24 24v36h-48V64a24 24 0 0 1 24-24z" fill="#ffe7ad" />
    {[0, 1].map((k) => <g key={k} transform={k ? 'translate(320) scale(-1 1)' : undefined}><path d="M0 0h118C112 46 84 74 40 84L46 120H0z" fill="#a51d2d" /><path d="M20 0C22 40 20 80 14 120M46 0C46 36 40 62 28 86M76 0C74 26 64 48 48 66" stroke="#6d0f1c" strokeWidth="4" fill="none" /><path d="M26 82l34-6 2 7-34 7z" fill="#e9b93a" /></g>)}
    <path d="M0 0h320v12q-16 12-32 0t-32 0-32 0-32 0-32 0-32 0-32 0-32 0-32 0-32 0z" fill="#c22a3b" /><path d="M0 104h320v16H0z" fill="#5a2415" />
  </>,
  // Лондон в тумане: Биг-Бен и Темза.
  immortal: <>
    <path d="M0 0h320v120H0z" fill="#8c9aa8" /><circle cx="70" cy="34" r="17" fill="#f3e6c0" fillOpacity="0.8" />
    <path d="M0 92V66h26V56h22v10h30V48h16v18h34v26zM250 92V60h20V50h24v10h26v32z" fill="#5f6d7c" />
    <path d="M196 94V34h-3v-6h5L208 6l10 22h5v6h-3v60z" fill="#3f4b59" /><circle cx="208" cy="44" r="8" fill="#fbeeb9" stroke="#2c3642" strokeWidth="2" /><path d="M208 39v5l3 2" stroke="#2c3642" strokeWidth="1.800" fill="none" />
    <path d="M120 94V72h76v22zM126 72l6-12 6 12zM154 72l6-12 6 12z" fill="#4c5968" /><Windows at={[[128, 78], [142, 78], [156, 78], [170, 78], [184, 78]]} />
    <path d="M0 92h320v28H0z" fill="#46596b" /><path d="M20 102h60M110 108h90M230 100h60" stroke="#a9bccb" strokeWidth="2" strokeLinecap="round" />
  </>,
  // Берлин: Бранденбургские ворота и липы.
  evergreen: <>
    <path d="M0 0h320v120H0z" fill="#bfe0cf" /><path d="M0 92h320v28H0z" fill="#6e9a5f" />
    <path d="M88 44h144v12H88zM96 34h128v10H96z" fill="#d9c59a" /><path d="M94 56h10v40H94zM119 56h10v40h-10zM144 56h10v40h-10zM168 56h10v40h-10zM193 56h10v40h-10zM218 56h10v40h-10z" fill="#c4ad7c" /><path d="M86 94h148v6H86z" fill="#b09867" />
    <path d="M140 34l6-10h6l4-8 4 8h8l8 10z" fill="#4f7d6c" />
    {[24, 58, 262, 298].map((x, i) => <g key={x}><path d={`M${x - 2} 100V76h4v24z`} fill="#6b4528" /><circle cx={x} cy={62} r={18 + (i % 2) * 3} fill={i % 2 ? '#3f8451' : '#4f9860'} /></g>)}
  </>,
  // Венский вечер и колесо обозрения.
  vienna: <>
    <path d="M0 0h320v120H0z" fill="#33285a" /><path d="M0 60h320v60H0z" fill="#e58a63" fillOpacity="0.45" />
    <g stroke="#f3d9b0" strokeWidth="2" fill="none"><circle cx="226" cy="54" r="38" /><circle cx="226" cy="54" r="30" />{Array.from({ length: 8 }, (_, i) => <path key={i} d="M226 16V92" transform={`rotate(${i * 22.5} 226 54)`} strokeWidth="1" />)}<path d="M226 54L204 104M226 54L248 104" strokeWidth="3.500" /></g>
    {Array.from({ length: 10 }, (_, i) => <path key={i} d="M222 12h8v7h-8z" fill="#c8394b" transform={`rotate(${i * 36} 226 54)`} />)}
    <path d="M0 104V70h20l14-14 14 14h22v-8h26v8h40v34z" fill="#1f1838" /><path d="M46 74V20l5-12 5 12v54z" fill="#1f1838" /><Windows at={[[10, 80], [28, 80], [60, 80], [80, 76], [98, 80], [116, 80]]} />
    <path d="M0 102h320v18H0z" fill="#171129" />
  </>,
  // Ночной Нью-Йорк.
  century: <>
    <path d="M0 0h320v120H0z" fill="#0f1c3d" />{[[18, 14], [90, 8], [140, 22], [250, 10], [300, 26], [196, 12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.500" fill="#fff" />)}
    <path d="M0 110V52h28v14h20V36h30v30h18v44zM214 110V44h26v-10h20v28h22V50h38v60z" fill="#24376a" />
    <path d="M140 110V50h6V34h8V20h3V4h4v16h3v14h8v16h6v60z" fill="#3a5191" /><path d="M100 110V72h34v38zM184 110V64h26v46z" fill="#1a2a55" />
    <Windows at={[[6, 62], [16, 74], [54, 46], [66, 60], [54, 78], [146, 58], [162, 58], [146, 76], [162, 76], [154, 92], [106, 80], [120, 92], [190, 72], [200, 88], [222, 54], [246, 70], [290, 60], [304, 76], [266, 74]]} />
    <path d="M0 106h320v14H0z" fill="#0a1229" />
  </>,
}

/** Место, где сыграли партию. */
export const Backdrop = ({ id }: { id: Classic['id'] }) => <svg className="backdrop" viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{DRAW[id]}</svg>
