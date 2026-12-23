import { useEffect, useMemo, useRef, useState } from 'react'
import type { Move } from 'chess.js'
import Board from '../Board'
import { Icon, type IconName } from '../Icon'
import { San, pieceName } from '../San'
import Screen from '../Screen'
import Rostok, { Verdict } from '../Rostok'
import { t } from '../i18n'
import { LESSONS } from '../lessons'
import { usePieces } from '../pieces'
import { recordDrill, useProgress } from '../progress'
import { PUZZLES, puzzleMoves } from '../puzzles'
import { playSound } from '../sound'
import type { Drill } from '../state'
import { nb } from '../text'
import { moveNumber } from '../tree'
import { EMPTY_BOARD, SQUARES, askSquare, forcing, pieceAt } from '../vision'

const NAMES: Record<Drill, [string, string, IconName]> = {
  coords: [t('Координаты'), t('Сайт называет поле, вы его находите. Доска без букв и цифр, минута на попытку.'), 'board'],
  checks: [t('Шахи и взятия'), t('Найдите в позиции все шахи и взятия. Так меньше пропускают угрозы. Минута на попытку.'), 'eye'],
  blind: [t('Вслепую'), t('Ходы записаны, но фигуры на доске не двигаются. Скажите, что стоит на поле. Три ошибки — конец.'), 'tree'],
}
const SECONDS = 60
/** Сколько секунд стоит ошибка. */
const FINE = 3
const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]

export default function Vision({ route: [, id] }: { route: string[] }) {
  const { vision } = useProgress()
  const [result, setResult] = useState<{ score: number; best: boolean } | null>(null)
  const [round, setRound] = useState(0)
  const drill = Object.hasOwn(NAMES, id ?? '') ? (id as Drill) : null

  if (!drill)
    return (
      <main className="page">
        <h1>{t('Зрение доски')}</h1>
        <p className="lead">{nb(t('Короткие упражнения, после которых проще считать ходы и замечать угрозы.'))}</p>
        <ul className="modes drills">
          {(Object.keys(NAMES) as Drill[]).map((d) => (
            <li key={d}><a href={`#/vision/${d}`}><Icon name={NAMES[d][2]} /><span><b>{NAMES[d][0]}</b>{nb(NAMES[d][1])}{vision[d] > 0 && <small>{t('Рекорд: {n}', { n: vision[d] })}</small>}</span></a></li>
          ))}
        </ul>
      </main>
    )

  function finish(score: number) {
    const best = recordDrill(drill!, score)
    playSound(best ? 'win' : 'draw')
    setResult({ score, best })
  }
  if (result || round === 0)
    return (
      <main className="page empty">
        <a className="back" href="#/vision"><Icon name="back" />{t('Зрение доски')}</a>
        <Rostok feeling={!result ? 'calm' : result.best ? 'wow' : 'happy'} />
        <h1>{result ? t('Результат: {n}', { n: result.score }) : NAMES[drill][0]}</h1>
        <p className="lead">{nb(result ? (result.best ? t('Новый рекорд!') : t('Ваш рекорд: {n}.', { n: vision[drill] })) : NAMES[drill][1])}</p>
        <button className="btn btn-main btn-big" autoFocus onClick={() => { setResult(null); setRound(round + 1) }}>{result ? t('Ещё раз') : t('Начать')}</button>
      </main>
    )
  const Exercise = { coords: Coords, checks: Checks, blind: Blind }[drill]
  return <Exercise key={round} onEnd={finish} />
}

interface Props { onEnd: (score: number) => void }
const BACK = { href: '#/vision', name: t('Зрение доски') }

/** Минута на попытку. Ошибка отнимает время. */
function useTimer(onEnd: () => void) {
  const end = useRef(Date.now() + SECONDS * 1000)
  const [left, setLeft] = useState(SECONDS)
  const done = useRef(onEnd)
  done.current = onEnd
  useEffect(() => {
    const timer = setInterval(() => {
      const s = Math.max(0, Math.ceil((end.current - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) {
        clearInterval(timer)
        done.current()
      }
    }, 100)
    return () => clearInterval(timer)
  }, [])
  return { left, fine: () => { end.current -= FINE * 1000 } }
}
const Clock = ({ left }: { left: number }) => <p className={`clock${left <= 10 ? ' is-low' : ''}`} role="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>

function Coords({ onEnd }: Props) {
  const [score, setScore] = useState(0)
  const [square, setSquare] = useState(() => any(SQUARES))
  const [flipped, setFlipped] = useState(false)
  const [last, setLast] = useState<{ square: string; ok: boolean } | null>(null)
  const { left, fine } = useTimer(() => onEnd(score))

  function pick(s: string) {
    const ok = s === square
    setLast({ square: s, ok })
    playSound(ok ? 'move' : 'wrong')
    if (!ok) return fine()
    setScore(score + 1)
    setSquare(any(SQUARES.filter((x) => x !== square)))
    // Каждые пять полей смотрим с другой стороны.
    if ((score + 1) % 5 === 0) {
      setFlipped(!flipped)
      setLast(null)
    }
  }
  return (
    <Screen
      heat={false}
      title={t('Координаты')} back={BACK} drawId="coords"
      board={<Board fen={EMPTY_BOARD} flipped={flipped} active={false} bare selected={null} onSelect={() => {}} onMove={() => false} onPick={pick} tint={last ? { [last.square]: last.ok ? 'rgb(90 170 80 / 0.75)' : 'rgb(200 50 40 / 0.7)' } : undefined} />}
      controls={<button className="btn" onClick={() => onEnd(score)}>{t('Закончить')}</button>}
      side={null}
    >
      <Clock left={left} />
      <div className="verdict" aria-live="assertive"><strong className="big-square">{square}</strong><p>{flipped ? t('Вы сидите за чёрных: a1 вверху справа.') : t('Вы сидите за белых: a1 внизу слева.')}</p></div>
      <p className="meta"><span>{t('Найдено')} <b>{score}</b></span><span>{t('Ошибка отнимает {n} секунды', { n: FINE })}</span></p>
    </Screen>
  )
}

function nextPosition(skip: string) {
  for (;;) {
    const p = any(PUZZLES)
    const first = puzzleMoves(p)[0]
    const list = forcing(first.after)
    if (p.id !== skip && list.length >= 2 && list.length <= 7) return { id: p.id, first, list }
  }
}

function Checks({ onEnd }: Props) {
  const [score, setScore] = useState(0)
  const [at, setAt] = useState(() => nextPosition(''))
  const [found, setFound] = useState<Move[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const { left, fine } = useTimer(() => onEnd(score))
  const side = at.first.color === 'w' ? 'b' : 'w'

  function onMove(m: Move) {
    const key = m.from + m.to
    if (!at.list.includes(key)) {
      playSound('wrong')
      setNote(t('Это не шах и не взятие.'))
      fine()
    } else if (found.some((x) => x.from + x.to === key)) setNote(t('Этот ход уже найден.'))
    else {
      playSound(m.captured ? 'capture' : 'check')
      setNote('')
      setScore(score + 1)
      if (found.length + 1 === at.list.length) {
        setAt(nextPosition(at.id))
        setFound([])
      } else setFound([...found, m])
    }
    return false
  }
  return (
    <Screen
      heat={false}
      title={t('Шахи и взятия')} back={BACK} drawId={at.id}
      board={<Board fen={at.first.after} lastMove={at.first} flipped={side === 'b'} selected={selected} onSelect={setSelected} onMove={onMove} arrows={[]} />}
      controls={<><button className="btn" onClick={() => { setAt(nextPosition(at.id)); setFound([]); setNote(''); fine() }}>{t('Другая позиция')}</button><button className="btn" onClick={() => onEnd(score)}>{t('Закончить')}</button></>}
      side={null}
    >
      <Clock left={left} />
      <div className="verdict" aria-live="polite">
        <strong>{side === 'w' ? t('Ход белых') : t('Ход чёрных')}</strong>
        <p>{note || t('Осталось найти: {n}', { n: at.list.length - found.length })}</p>
      </div>
      <p className="found-moves">{found.map((m) => <b key={m.lan}><San move={m} /></b>)}</p>
      <p className="meta"><span>{t('Найдено')} <b>{score}</b></span><span>{t('Ошибка отнимает {n} секунды', { n: FINE })}</span></p>
    </Screen>
  )
}

const CHOICES = ['K', 'Q', 'R', 'B', 'N', 'P']
const LIVES = 3

function Blind({ onEnd }: Props) {
  const pieces = usePieces()
  const [moves] = useState(() => {
    const lesson = any(Object.values(LESSONS).filter((l) => l.section === 'gambits'))
    return any(lesson.chapters.filter((c) => c.moves.length >= 10)).moves
  })
  const [ply, setPly] = useState(2)
  const [score, setScore] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [square, setSquare] = useState(() => askSquare(moves.slice(0, 2), ''))
  /** Ответ неверный: показываем настоящую позицию. */
  const [shown, setShown] = useState(false)
  const played = moves.slice(0, ply)
  const fen = played.at(-1)!.after
  const answer = useMemo(() => pieceAt(fen, square), [fen, square])
  const name = (code: string) => (code ? `${code[0] === 'w' ? t('белые') : t('чёрные')}: ${pieceName(code[1])}` : t('Пусто'))

  function say(code: string) {
    if (code === answer) {
      playSound('right')
      setScore(score + 1)
      // Верный ответ продвигает партию. Когда она кончилась, спрашиваем о последней позиции.
      const to = Math.min(moves.length, ply + 1)
      setPly(to)
      setSquare(askSquare(moves.slice(0, to), square))
    } else {
      playSound('wrong')
      setWrong(wrong + 1)
      setShown(true)
    }
  }
  return (
    <Screen
      heat={false}
      title={t('Вслепую')} back={BACK} drawId="blind"
      board={<Board fen={shown ? fen : moves[0].before} active={false} selected={null} onSelect={() => {}} onMove={() => false} tint={{ [square]: 'rgb(214 205 74 / 0.72)' }} />}
      controls={<button className="btn" onClick={() => onEnd(score)}>{t('Закончить')}</button>}
      side={null}
    >
      <p className="blind-moves">{played.map((m, i) => <span key={i}>{m.color === 'w' && <span className="num">{moveNumber(m)} </span>}<b><San move={m} /></b></span>)}</p>
      <Verdict tone={shown ? 'bad' : null}>
        <strong>{shown ? t('На {square}: {piece}', { square, piece: name(answer).toLowerCase() }) : t('Что стоит на {square}?', { square })}</strong>
        <p>{shown ? t('Так выглядит доска после этих ходов.') : t('На доске начальная расстановка. Сыграйте ходы в уме.')}</p>
      </Verdict>
      {shown ? (
        <button className="btn btn-main" autoFocus onClick={() => (wrong === LIVES ? onEnd(score) : (setShown(false), setSquare(askSquare(played, square))))}>{wrong === LIVES ? t('К результату') : t('Дальше')}</button>
      ) : (
        <div className="piece-choice" role="group" aria-label={t('Что стоит на {square}?', { square })}>
          {['w', 'b'].flatMap((c) => CHOICES.map((p) => <button key={c + p} aria-label={name(c + p)} title={name(c + p)} onClick={() => say(c + p)}>{pieces[c + p]()}</button>))}
          <button className="btn" onClick={() => say('')}>{t('Пусто')}</button>
        </div>
      )}
      <p className="meta"><span>{t('Верно')} <b>{score}</b></span><span>{t('Ошибок')} <b>{t('{done} из {total}', { done: wrong, total: LIVES })}</b></span></p>
    </Screen>
  )
}
