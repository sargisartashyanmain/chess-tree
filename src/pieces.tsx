import type { ReactNode } from 'react'
import { defaultPieces, type PieceRenderObject } from 'react-chessboard'
import { t } from './i18n'
import { useLook, type Look } from './look'

const FLAT: Record<string, ReactNode> = {
  P: <><circle cx="22.5" cy="14.5" r="6" /><path d="M20 20h5l4.500 13h-14z" /></>,
  R: <path d="M12 9h5v4h3.500V9h4v4H28V9h5v9l-3 3v12H15V21l-3-3z" />,
  B: <><circle cx="22.5" cy="6.800" r="2.600" /><path d="M22.500 10c6 4.500 8 9 8 13s-3 6-3 10h-10c0-4-3-6-3-10s2-8.500 8-13z" /></>,
  N: <path d="M14.500 33c0-7 7-8.500 7-14-3 .8-5 4.500-8.500 4-2.600-.5-2.200-3.700-1-5.200L18 9.500 18.500 5l4.500 3.200C31 9.500 34 17 32 33z" />,
  Q: <><path d="M8.500 14l6.500 8.500L16.500 10l6 11.500 6-11.500L30 22.500l6.500-8.500L32 33H13z" /><circle cx="8.500" cy="12.500" r="2.300" /><circle cx="16.500" cy="8.500" r="2.300" /><circle cx="28.500" cy="8.500" r="2.300" /><circle cx="36.500" cy="12.500" r="2.300" /></>,
  K: <><path d="M20.900 4h3.200v3.600h3.600v3.200h-3.600v5h-3.200v-5h-3.600V7.600h3.600z" /><path d="M22.500 19C18 13 9.500 14 9.500 20.500c0 5 4.500 7 5.500 12.500h15c1-5.500 5.500-7.500 5.500-12.500C35.500 14 27 13 22.500 19z" /></>,
}
const flat = (color: 'w' | 'b', shape: string) => () => (
  <svg viewBox="0 0 45 45" width="100%" height="100%" fill={color === 'w' ? '#fff' : '#2c2b33'} stroke={color === 'w' ? '#3a3942' : '#e9e7ee'} strokeWidth="1.3" strokeLinejoin="round">
    {FLAT[shape]}
    <rect x="10.500" y="33" width="24" height="6" rx="2" />
  </svg>
)

type Paint = { fill: string; line: string }
const shaped = (paint: Record<'w' | 'b', Paint>, extra?: (color: 'w' | 'b', shape: string) => ReactNode, className?: string) => (code: string) => {
  const color = code[0] as 'w' | 'b'
  return () => (
    <svg className={className} viewBox="0 0 45 45" width="100%" height="100%" fill={paint[color].fill} stroke={paint[color].line} strokeWidth="1.600" strokeLinejoin="round">
      {FLAT[code[1]]}
      <rect x="10.500" y="33" width="24" height="6" rx="2" />
      {extra?.(color, code[1])}
    </svg>
  )
}
/** Листья на лесных фигурах: у коня грива, у остальных росток. */
const LEAVES: Record<string, [number, number, number][]> = { P: [[23, 9, 35]], R: [[22.5, 9, 30]], B: [[23, 5, 40]], N: [[31, 13, 75], [33, 20, 95], [33, 27, 110]], Q: [[17, 7, 10], [29, 7, 40]], K: [[28, 9, 60]] }
const leafy = (color: 'w' | 'b', shape: string) => LEAVES[shape].map(([x, y, turn]) => <path key={turn} d="M0 0C-3.500-2.500-3-7 0-9.500C3-7 3.500-2.500 0 0z" transform={`translate(${x} ${y}) rotate(${turn})`} fill={color === 'w' ? '#5fae4e' : '#a6dc7c'} stroke={color === 'w' ? '#2d5a2a' : '#1f3a1d'} strokeWidth="1" />)

/** Фишки с буквами, как в записи ходов: удобно тем, кто путает фигуры. */
const letterOf = (shape: string) => ({ P: t('п'), N: t('К'), B: t('С'), R: t('Л'), Q: t('Ф'), K: t('Кр') })[shape]!
const disc = (code: string) => () => {
  const white = code[0] === 'w'
  const text = letterOf(code[1])
  return (
    <svg viewBox="0 0 45 45" width="100%" height="100%">
      <circle cx="22.500" cy="23" r="17" fill={white ? '#fffaf0' : '#2b2622'} stroke={white ? '#4a2f1a' : '#f1e6d0'} strokeWidth="1.800" />
      <circle cx="22.500" cy="23" r="13.500" fill="none" stroke={white ? '#c9a878' : '#8d7a62'} strokeWidth="1" />
      <text x="22.500" y={text.length > 1 ? 28.5 : 30} textAnchor="middle" fontSize={text.length > 1 ? 15.5 : 20} fontWeight="700" fontFamily="'Podkova Variable', Georgia, serif" fill={white ? '#2a1a0e' : '#fff6e2'}>{text}</text>
    </svg>
  )
}

const codes = Object.keys(defaultPieces)
const recolor = (white: string, black: string): PieceRenderObject =>
  Object.fromEntries(codes.map((c) => [c, (props) => defaultPieces[c]({ ...props, fill: c[0] === 'w' ? white : black })]))

/** Наборы создаём один раз: доска перерисовывает фигуру, если сменилась её функция. */
export const SETS: Record<Look['pieces'], PieceRenderObject> = {
  classic: defaultPieces,
  wood: recolor('#f2d29a', '#5e3820'),
  flat: Object.fromEntries(codes.map((c) => [c, flat(c[0] as 'w' | 'b', c[1])])),
  forest: Object.fromEntries(codes.map((c) => [c, shaped({ w: { fill: '#f6e3ba', line: '#4a2f1a' }, b: { fill: '#4a3524', line: '#f0dfbb' } }, leafy)(c)])),
  neon: Object.fromEntries(codes.map((c) => [c, shaped({ w: { fill: '#0e3b47', line: '#5ff4ff' }, b: { fill: '#3d0d33', line: '#ff6fd8' } }, undefined, 'neon')(c)])),
  letters: Object.fromEntries(codes.map((c) => [c, disc(c)])),
}
export const usePieces = () => SETS[useLook().pieces]
