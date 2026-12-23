import { useSyncExternalStore } from 'react'

export const COLORS = { green: '#2c7a4b', red: '#c4372a', blue: '#2b5fb8', yellow: '#dba400' } as const
export type Color = keyof typeof COLORS
/** Без to — кружок на поле, с to — стрелка. */
export interface Shape { from: string; to?: string; color: Color }

interface State {
  /** Режим карандаша: рисуют левой кнопкой или пальцем. */
  on: boolean
  color: Color
  /** Рисунки помнятся для каждой позиции отдельно. */
  shapes: Record<string, Shape[]>
}

let state: State = { on: false, color: 'green', shapes: {} }
const listeners = new Set<() => void>()
function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export const useDrawing = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )

export const boardKey = (fen: string) => fen.split(' ')[0]
export const setPencil = (on: boolean) => set({ on })
export const setColor = (color: Color) => set({ color })

/** Повторный рисунок того же цвета стирает прежний, другого — перекрашивает. */
export function toggleShape(list: Shape[], shape: Shape): Shape[] {
  const same = (s: Shape) => s.from === shape.from && s.to === shape.to
  const old = list.find(same)
  const rest = list.filter((s) => !same(s))
  return old?.color === shape.color ? rest : [...rest, shape]
}
export const draw = (key: string, shape: Shape) => set({ shapes: { ...state.shapes, [key]: toggleShape(state.shapes[key] ?? [], shape) } })
export const erase = (key: string) => set({ shapes: { ...state.shapes, [key]: [] } })
export const eraseAll = () => set({ shapes: {} })
