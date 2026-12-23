import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { START, goToTrail, newGame, playTrail } from './game'
import { follow, groupByPiece, moveNumber, movesFor, trunk } from './tree'

const line = (...sans: string[]) => {
  const chess = new Chess()
  sans.forEach((san) => chess.move(san))
  return chess.history({ verbose: true })
}
const view = (game: ReturnType<typeof newGame>) => trunk(game).map((r) => `${r.move.san}:${r.kind}`)

describe('дерево ходов', () => {
  it('в начале ствол пуст, доступны 20 ходов, пешки собраны в одну группу', () => {
    expect(trunk(newGame())).toEqual([])
    const groups = groupByPiece(movesFor(newGame().fen))
    expect(groups.flat()).toHaveLength(20)
    expect(groups).toHaveLength(3)
    expect(groups[0]).toHaveLength(16)
  })

  it('ходы обеих сторон идут одним стволом', () => {
    expect(view(playTrail(newGame(), line('e4', 'e5', 'Nf3')))).toEqual(['e4:path', 'e5:path', 'Nf3:current'])
  })

  it('другой ход становится стволом, прежний остаётся веткой', () => {
    let game = playTrail(newGame(), line('e4', 'e5', 'Nf3'))
    game = playTrail(game, line('e4', 'c5'))
    expect(view(game)).toEqual(['e4:path', 'c5:current'])
    const [other] = trunk(game)[1].others
    expect(follow(game, other, 5).map((m) => m.san)).toEqual(['e5', 'Nf3'])
  })

  it('возврат назад сохраняет продолжение, повтор ходов не создаёт дублей', () => {
    const full = playTrail(newGame(), line('e4', 'e5', 'Nf3'))
    const back = goToTrail(full, line('e4'))
    expect(view(back)).toEqual(['e4:current', 'e5:ahead', 'Nf3:ahead'])
    expect(view(goToTrail(full, []))).toEqual(['e4:ahead', 'e5:ahead', 'Nf3:ahead'])
    expect(goToTrail(full, []).current).toBe(START)
    expect(Object.keys(playTrail(back, line('e4', 'e5')).nodes)).toHaveLength(4)
  })

  it('после мата ходов нет, номера берутся из позиции', () => {
    const mate = line('f3', 'e5', 'g4', 'Qh4#')
    expect(movesFor(mate[3].after)).toHaveLength(0)
    expect(mate.map(moveNumber)).toEqual(['1.', '1…', '2.', '2…'])
  })
})
