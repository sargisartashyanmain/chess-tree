import { Chess, type Move } from 'chess.js'
import { t } from './i18n'

/** Партия на главной: Морфи в парижской опере, 1858. */
export const GAME = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#'.split(' ')

/** Ветки дерева: чем ещё можно было продолжить вместо хода с этим номером (счёт с нуля). */
export const BRANCHES: Record<number, string[]> = {
  1: ['c5', 'Nf3'], 3: ['Nc6', 'Bb5'], 5: ['exd4', 'Nxd4'], 8: ['gxf3', 'dxe5'], 11: ['Qf6', 'Qb3'], 14: ['Qxb7', 'Qb4+'],
  17: ['Na6', 'Bxa6'], 18: ['Be2', 'h6'], 19: ['Qb4+', 'Qxb4'], 21: ['Kd8', 'O-O-O+'], 24: ['Bxf6', 'Qxf6'], 27: ['Qb4', 'Bxf6'], 29: ['Qxd7', 'Qb8+'],
}

export const NOTES: Record<number, string> = {
  12: t('Ферзь бьёт сразу по f7 и b7.'),
  18: t('Конь отдан за две пешки: король чёрных застрял в центре.'),
  22: t('Рокировка вводит ладью в атаку.'),
  24: t('Ладья отдана, чтобы убрать последнего защитника.'),
  30: t('Белые отдают ферзя!'),
  32: t('Мат. Атаку закончили две последние фигуры белых: ладья и слон.'),
}

export interface Actor { id: string; code: string; at: string; gone: boolean }

/** Ходы и места всех фигур после каждого хода: фигура сохраняет имя и поэтому может скользить по доске. */
export function film(game = GAME): { moves: Move[]; frames: Actor[][] } {
  const chess = new Chess()
  let actors: Actor[] = chess.board().flat().flatMap((p) => (p ? [{ id: p.square, code: p.color + p.type.toUpperCase(), at: p.square as string, gone: false }] : []))
  const frames = [actors]
  const moves = game.map((san) => {
    const m = chess.move(san)
    actors = actors.map((a) => {
      if (a.gone) return a
      if (a.at === m.from) return { ...a, at: m.to }
      if (a.at === m.to) return { ...a, gone: true }
      if (m.san.startsWith('O-O-O')) return a.at === `a${m.from[1]}` ? { ...a, at: `d${m.from[1]}` } : a
      if (m.san.startsWith('O-O') && a.at === `h${m.from[1]}`) return { ...a, at: `f${m.from[1]}` }
      return a
    })
    frames.push(actors)
    return m
  })
  return { moves, frames }
}
