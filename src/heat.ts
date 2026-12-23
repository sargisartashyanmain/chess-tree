import { createContext, useSyncExternalStore } from 'react'
import { Chess, type Square } from 'chess.js'
import { SQUARES } from './vision'

/** Сколько фигур каждой стороны бьют или защищают поле. */
export function control(fen: string): Record<string, [white: number, black: number]> {
  const chess = new Chess(fen, { skipValidation: true })
  return Object.fromEntries(SQUARES.map((s) => [s, [chess.attackers(s as Square, 'w').length, chess.attackers(s as Square, 'b').length]]))
}

let on = false
const listeners = new Set<() => void>()
export function setHeat(next: boolean) {
  on = next
  listeners.forEach((l) => l())
}
export const useHeat = () => useSyncExternalStore((l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}, () => on)

/** Показывает ли этот экран карту полей: в партии с живым соперником и в тестах её нет. */
export const HeatContext = createContext(false)

export const HEAT = { w: '38 104 214', b: '206 32 74', even: '92 92 98' }
/** Краска поля: чем больше перевес, тем гуще. */
export function paint([w, b]: [number, number]): string | null {
  if (!w && !b) return null
  if (w === b) return `rgb(${HEAT.even} / 0.6)`
  return `rgb(${w > b ? HEAT.w : HEAT.b} / ${[0.5, 0.66, 0.82][Math.min(3, Math.abs(w - b)) - 1]})`
}
