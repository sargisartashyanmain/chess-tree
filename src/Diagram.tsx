import { usePieces } from './pieces'

/** Неподвижная доска-картинка, как диаграмма в шахматной книге. */
export default function Diagram({ fen, side = 'w', marks = [] }: { fen: string; side?: 'w' | 'b'; marks?: string[] }) {
  const pieces = usePieces()
  const cells = fen.split(' ')[0].split('/').flatMap((row, y) => {
    let x = 0
    return [...row].flatMap((ch) => {
      if (/\d/.test(ch)) {
        x += Number(ch)
        return []
      }
      return [{ x: x++, y, ch }]
    })
  })
  const place = (x: number, y: number) => ({ left: `${(side === 'w' ? x : 7 - x) * 12.5}%`, top: `${(side === 'w' ? y : 7 - y) * 12.5}%` })
  return (
    <span className="diagram" aria-hidden="true">
      {marks.map((m) => <i key={m} style={place(m.charCodeAt(0) - 97, 8 - Number(m[1]))} />)}
      {cells.map(({ x, y, ch }) => (
        <span key={`${x}${y}`} style={place(x, y)}>{pieces[(ch < 'a' ? 'w' : 'b') + ch.toUpperCase()]()}</span>
      ))}
    </span>
  )
}
