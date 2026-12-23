import { Chess, type Move } from 'chess.js'
import { t } from './i18n'

export interface ParsedLine {
  moves: Move[]
  notes: (string | undefined)[]
}

/** Разбирает «e4 e5 f4 {Пояснение.} exf4» на ходы и пояснения к ним. */
export function parseLine(text: string, fen?: string): ParsedLine {
  const chess = new Chess(fen)
  const notes: (string | undefined)[] = []
  for (const [, note, san] of text.matchAll(/\{([^}]*)\}|(\S+)/g)) {
    if (san) {
      chess.move(san)
      notes.push(undefined)
    } else notes[notes.length - 1] = t(note)
  }
  return { moves: chess.history({ verbose: true }), notes }
}
