import type { ReactNode } from 'react'
import { defaultPieces, type PieceRenderObject } from 'react-chessboard'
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

const codes = Object.keys(defaultPieces)
const recolor = (white: string, black: string): PieceRenderObject =>
  Object.fromEntries(codes.map((c) => [c, (props) => defaultPieces[c]({ ...props, fill: c[0] === 'w' ? white : black })]))

/** Наборы создаём один раз: доска перерисовывает фигуру, если сменилась её функция. */
export const SETS: Record<Look['pieces'], PieceRenderObject> = {
  classic: defaultPieces,
  wood: recolor('#f2d29a', '#5e3820'),
  flat: Object.fromEntries(codes.map((c) => [c, flat(c[0] as 'w' | 'b', c[1])])),
}
export const usePieces = () => SETS[useLook().pieces]
