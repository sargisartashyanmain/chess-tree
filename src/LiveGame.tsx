import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import { San } from './San'
import { BRANCHES, NOTES, film } from './opera'
import { t } from './i18n'
import { lively } from './look'
import { usePieces } from './pieces'
import { nb } from './text'
import { moveNumber } from './tree'

const { moves, frames } = film()
const ROW = 38
const X = 32

/** Ход в дереве: рисунок фигуры вместо буквы, как в остальных записях. */
function Label({ san, x, y }: { san: string; x: number; y: number }) {
  const pieces = usePieces()
  const piece = /^[NBRQK]/.test(san)
  return (
    <>
      {piece && <svg x={x - 3} y={y - 12} width="23" height="23">{pieces[`w${san[0]}`]()}</svg>}
      <text x={x + (piece ? 20 : 0)} y={y + 5}>{(piece ? san.slice(1) : san).replaceAll('O', '0')}</text>
    </>
  )
}

/** Дерево растёт вниз вслед за партией. Главная линия слева, возможные ветки уходят вправо. */
function Tree({ step }: { step: number }) {
  const shown = Math.max(1, step)
  return (
    <div className="live-tree" aria-hidden="true">
      <svg width="216" height={(moves.length + 1) * ROW} style={{ '--shown': shown, '--row': `${ROW}px` } as React.CSSProperties}>
        {moves.slice(0, step).map((m, i) => {
          const y = (i + 0.5) * ROW
          const branch = BRANCHES[i]
          return (
            <g key={i} className={i === step - 1 ? 'is-now' : undefined}>
              {i > 0 && <path pathLength="1" d={`M${X} ${y - ROW}V${y}`} />}
              {branch && <>
                <path className="is-branch" pathLength="1" d={`M${X} ${y - ROW}C${X} ${y - ROW / 2} ${X + 94} ${y - ROW / 2} ${X + 94} ${y}V${y + ROW * 0.9}`} />
                {branch.map((san, k) => <g key={san} className="is-branch"><Label san={san} x={X + 104} y={y + k * ROW * 0.9} /></g>)}
                <circle className="is-branch" cx={X + 94} cy={y} r="4" /><circle className="is-branch" cx={X + 94} cy={y + ROW * 0.9} r="4" />
              </>}
              <circle cx={X} cy={y} r={i === step - 1 ? 8 : 5.5} />
              <text x={X - 14} y={y + 5} textAnchor="end">{i % 2 ? '' : i / 2 + 1}</text>
              <Label san={m.san} x={X + 16} y={y} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/** Партия на главной играет сама. Её можно остановить, а без анимации она ждёт на последней позиции. */
export default function LiveGame() {
  const pieces = usePieces()
  const [step, setStep] = useState(() => (lively() ? 0 : moves.length))
  const [playing, setPlaying] = useState(lively)
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => setStep((s) => (s < moves.length ? s + 1 : 0)), step === moves.length ? 7000 : NOTES[step - 1] ? 2800 : 1300)
    return () => clearTimeout(timer)
  }, [step, playing])
  const move = moves[step - 1]
  const spot = (square: string) => ({ transform: `translate(${(square.charCodeAt(0) - 97) * 100}%, ${(8 - Number(square[1])) * 100}%)` })
  const note = Object.keys(NOTES).map(Number).filter((n) => n < step).at(-1)
  return (
    <div className="live">
      <div className="board-frame">
        <span className="diagram live-board" role="img" aria-label={t('Партия Морфи в парижской опере')}>
          {move && [move.from, move.to].map((s) => <i key={s} style={spot(s)} />)}
          {frames[step].map((a) => <span key={a.id} className={a.gone ? 'is-gone' : a.at === move?.to ? 'is-moving' : undefined} style={spot(a.at)}>{pieces[a.code]()}</span>)}
        </span>
      </div>
      <Tree step={step} />
      <div className="live-note">
        <button className="btn btn-icon" aria-label={playing ? t('Остановить') : t('Показать партию')} onClick={() => setPlaying(!playing)}><Icon name={playing ? 'pause' : 'start'} /></button>
        <p>
          <b>{nb(t('Морфи — герцог Брауншвейгский и граф Изуар, Париж, 1858'))}</b>
          <span>{note !== undefined && <>{moveNumber(moves[note])} <San move={moves[note]} /> {nb(NOTES[note])}</>}</span>
        </p>
      </div>
    </div>
  )
}
