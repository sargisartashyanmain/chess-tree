import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import type { Move } from 'chess.js'
import Badge from './Badge'
import Board from './Board'
import Coach from './Coach'
import { Icon } from './Icon'
import Diagram from './Diagram'
import Scales from './Scales'
import { San } from './San'
import Screen from './Screen'
import { aboutMove, points, summary } from './coach'
import { describe } from './describe'
import { boardKey } from './drawing'
import { team } from './engine'
import { accuracy, bestMoment, judge, leaveOwn, leaveTheory, type Judged } from './gameReview'
import { t } from './i18n'
import { lively } from './look'
import { QUALITIES, QUALITY, isBad, isWeak, type Quality } from './quality'
import { addMistakes, mistakeKey, useProgress } from './progress'
import type { Side } from './state'
import { nb } from './text'
import { moveNumber } from './tree'
import { why } from './why'

const ShareCard = lazy(() => import('./ShareCard'))

/** Готовые разборы: вернувшись к партии, не ждём второй раз. */
const finished = new Map<string, Judged[]>()
/** Точки на графике: только то, на что стоит посмотреть. */
const NOTABLE: Quality[] = ['brilliant', 'great', 'mistake', 'miss', 'blunder']

const MOMENT = {
  mate: t('Мат! Лучшее завершение партии.'),
  brilliant: t('Жертва, которая себя оправдала.'),
  great: t('Единственный сильный ход, и вы его нашли.'),
  punish: t('Соперник ошибся, и вы сразу этим воспользовались.'),
}

interface Props {
  moves: Move[]
  side: Side
  title: string
  onBack: () => void
  backName: string
  url?: string
}

/** Разбор сыгранной партии: оценка каждого хода, ошибки и место, где кончилась теория. */
export default function GameReview({ moves, side, title, onBack, backName, url }: Props) {
  const { repertoire, mistakes } = useProgress()
  const key = moves.map((m) => m.lan).join() + moves[0].before
  const [judged, setJudged] = useState<Judged[]>(() => finished.get(key) ?? [])
  const [part, setPart] = useState(0)
  const ready = judged.length > 0
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [at, setAt] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [card, setCard] = useState<'game' | 'moment' | null>(null)
  const [playing, setPlaying] = useState(false)
  /** Показываем на доске лучший ход вместо сыгранного. */
  const [hint, setHint] = useState(false)
  const theory = useMemo(() => leaveTheory(moves, side), [moves, side])
  const own = useMemo(() => leaveOwn(moves, repertoire[side]), [moves, repertoire, side])
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (ready) return
    let stop = false
    const engines = team()
    setError(false)
    setPart(0)
    judge(moves, engines, (x) => !stop && setPart(x))
      .then((list) => {
        if (stop) return
        finished.set(key, list)
        setJudged(list)
        setAt(0)
      })
      .catch(() => !stop && setError(true))
      .finally(engines.close)
    return () => {
      stop = true
      engines.close()
    }
  }, [moves, attempt])

  const show = (n: number) => {
    clearTimeout(replay.current)
    setHint(false)
    setAt(Math.max(0, Math.min(moves.length, n)))
  }
  const go = (n: number) => {
    setPlaying(false)
    show(n)
  }
  useEffect(() => {
    if (!playing) return
    if (at === moves.length) return setPlaying(false)
    const timer = setTimeout(() => show(at + 1), 1300)
    return () => clearTimeout(timer)
  }, [playing, at])
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
      go(at + (e.key === 'ArrowLeft' ? -1 : 1))
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [at])
  useEffect(() => {
    const el = list.current
    const row = el?.querySelector<HTMLElement>('[aria-current]')
    if (el && row) el.scrollTo({ top: row.offsetTop - el.clientHeight / 2, behavior: 'smooth' })
  }, [at])

  const move = moves[at - 1]
  const info = judged[at - 1]
  const errors = moves.flatMap((m, i) => (m.color === side && judged[i] && isBad(judged[i].quality) ? [i + 1] : []))
  const next = errors.find((n) => n > at)
  const count = (q: Quality, own: boolean) => judged.filter((j, i) => (moves[i].color === side) === own && j.quality === q).length
  const mine = move?.color === side
  const reason = move && info && isWeak(info.quality) ? why(move, info.reply, info.better, info.lost) : null

  // Свои ошибки становятся задачами, когда разбор закончен.
  useEffect(() => {
    if (!ready) return
    addMistakes(errors.flatMap((n) => {
      const best = judged[n - 1].better
      return best ? [{ fen: best.before, last: moves[n - 2]?.lan ?? '', played: moves[n - 1].lan, best: best.lan }] : []
    }))
  }, [ready])
  const saved = ready ? errors.filter((n) => mistakes[mistakeKey(moves[n - 1].before)]).length : 0

  const opening = own && own.ply >= (theory?.ply ?? 0) ? { ...own, name: t('Мой репертуар'), href: `#/repertoire/${side}` } : theory && { ...theory, name: `${theory.lesson.name}. ${theory.chapter.name}`, href: `#/gambits/${theory.lesson.id}/${theory.chapter.id}` }
  const off = opening && opening.expected.length ? moves[opening.ply] : undefined
  const exact = accuracy(moves, judged, side) ?? 0
  const exactRival = accuracy(moves, judged, side === 'w' ? 'b' : 'w')
  const moment = useMemo(() => (ready ? bestMoment(moves, judged, side) : null), [ready, judged])
  const star = moment && moves[moment.index]
  /** Сначала ставим позицию до хода, потом сам ход: видно, как он случился. */
  const replay = useRef(0)
  useEffect(() => () => clearTimeout(replay.current), [])
  function showMoment() {
    go(moment!.index)
    if (matchMedia('(max-width: 900px)').matches) window.scrollTo({ top: 0, behavior: lively() ? 'smooth' : 'auto' })
    replay.current = window.setTimeout(() => show(moment!.index + 1), 700)
  }
  const best = hint ? info?.better : null

  const theoryNote = (
    <div className="left-theory">
      {!opening ? (
        <p className="muted">{nb(t('Такого дебюта в уроках сайта пока нет.'))}</p>
      ) : off ? (
        <p>
          {off.color === side ? t('Вы ушли из теории:') : t('Соперник ушёл из теории:')}{' '}
          <button className="link" onClick={() => go(opening.ply + 1)}>{moveNumber(off)} <San move={off} /></button>.{' '}
          {t('В уроке здесь')} {opening.expected.slice(0, 3).map((m, i) => <span key={m.lan}>{i > 0 && ', '}<b><San move={m} /></b></span>)}.
        </p>
      ) : (
        <p>{nb(t('Партия шла по теории весь записанный вариант.'))}</p>
      )}
    </div>
  )

  return (
    <Screen
      title={title}
      back={{ onClick: onBack, name: backName }}
      board={
        <div className={ready ? 'with-bar' : undefined}>
          {ready && <Bar info={info} flipped={(side === 'b') !== flipped} />}
          <Board
            fen={best ? best.before : move?.after ?? (ready ? moves[0].before : moves.at(-1)!.after)}
            lastMove={best ? moves[at - 2] : ready ? move : moves.at(-1)}
            flipped={(side === 'b') !== flipped}
            active={false}
            arrows={best ? [best] : info?.reply && isBad(info.quality) ? [{ from: info.reply.from, to: info.reply.to, reply: true }] : []}
            mark={!best && move && info ? { square: move.to, quality: info.quality } : undefined}
            selected={null}
            onSelect={() => {}}
            onMove={() => false}
          />
        </div>
      }
      drawId={boardKey(best ? best.before : move?.after ?? moves[0].before)}
      controls={ready &&
        <>
          <button className="btn btn-icon" aria-label={t('К началу')} title={t('К началу')} disabled={at === 0} onClick={() => go(0)}><Icon name="first" /></button>
          <button className="btn btn-icon" aria-label={t('Назад')} disabled={at === 0} onClick={() => go(at - 1)}><Icon name="back" /></button>
          <button className="btn btn-icon" aria-label={playing ? t('Остановить') : t('Проиграть партию')} title={playing ? t('Остановить') : t('Проиграть партию')} onClick={() => { if (!playing && at === moves.length) show(0); setPlaying(!playing) }}><Icon name={playing ? 'pause' : 'start'} /></button>
          <button className="btn btn-icon" aria-label={t('Вперёд')} disabled={at === moves.length} onClick={() => go(at + 1)}><Icon name="next" /></button>
          <button className="btn btn-icon" aria-label={t('В конец')} title={t('В конец')} disabled={at === moves.length} onClick={() => go(moves.length)}><Icon name="last" /></button>
          <button className="btn btn-icon flip" aria-label={t('Перевернуть доску')} title={t('Перевернуть доску')} onClick={() => setFlipped((f) => !f)}><Icon name="flip" /></button>
        </>
      }
      side={ready &&
        <>
          <Scales over={!!move?.san.endsWith('#')} info={info} before={at > 1 ? judged[at - 2].white : 50} />
          <Graph moves={moves} judged={judged} at={at} onGo={go} />
          <ol className="game-moves" ref={list}>
            {moves.map((m, i) => (
              <li key={i} className={m.color === 'b' ? 'is-black' : undefined}>
                {(m.color === 'w' || i === 0) && <span className="num">{moveNumber(m)}</span>}
                <button aria-current={at === i + 1 ? 'step' : undefined} onClick={() => go(i + 1)}>
                  <San move={m} />
                  <Badge quality={judged[i].quality} />
                </button>
              </li>
            ))}
          </ol>
        </>
      }
    >
      {!ready ? (
        <div className="review-wait">
          {error ? (
            <p className="down" role="alert">{t('Движок остановился.')} <button className="link" onClick={() => setAttempt(attempt + 1)}>{t('Повторить')}</button></p>
          ) : (
            <>
              <Coach mood="think"><p><b>{t('Разбираем партию')}</b></p><p>{nb(part < 0.6 ? t('Смотрю каждый ход. Результат покажу, когда всё проверю.') : t('Проверяю важные моменты ещё раз, глубже.'))}</p></Coach>
              <div className="review-progress"><progress value={part} max={1} aria-label={t('Разбираем партию')} /><b>{Math.round(part * 100)}%</b></div>
            </>
          )}
        </div>
      ) : move && info ? (
        <>
          <div className="review-note" aria-live="polite">
            <Coach mood={(isBad(info.quality) === mine) && isBad(info.quality) ? 'sad' : isBad(info.quality) || ['brilliant', 'great', 'best'].includes(info.quality) && mine ? 'happy' : isWeak(info.quality) ? 'think' : 'calm'}>
              <p className="coach-head"><Badge quality={info.quality} silent /><b><San move={move} /></b><span>{QUALITY[info.quality].name}</span><b className="coach-score">{points(info.score)}</b></p>
              <p>{nb(aboutMove(info.quality, mine, at >> 1))} {info.drop >= 5 && nb(t('Шансы упали на {n}%.', { n: Math.round(info.drop) }))}</p>
              {reason && (reason.punish || reason.missed) && <p className="why">{nb([reason.punish, reason.missed].filter(Boolean).join(' '))}</p>}
              {info.reply && isBad(info.quality) && <p>{t('Лучший ответ:')} <b><San move={info.reply} /></b>. {nb(describe(info.reply))}</p>}
              {info.better && <p>{t('Сильнее было')} <b><San move={info.better} /></b>. {nb(describe(info.better))}</p>}
            </Coach>
          </div>
          <div className="review-next">
            <button className="btn btn-main" onClick={() => go(at === moves.length ? 0 : at + 1)}>{at === moves.length ? t('К итогам') : t('Далее')}</button>
            {info.better && <button className="btn" aria-pressed={hint} onClick={() => { setPlaying(false); setHint(!hint) }}>{hint ? t('Сыгранный ход') : t('Лучший ход')}</button>}
            {next && <button className="btn" onClick={() => go(next)}>{t('Следующая ошибка')}</button>}
          </div>
          {off && at === opening!.ply + 1 && theoryNote}
        </>
      ) : (
        <>
          <Coach mood={exact >= 75 ? 'happy' : 'calm'}><p>{nb(summary(exact, count('blunder', true), errors.length))}</p></Coach>
          <div className="accuracy" aria-live="polite">
            <p><span>{t('Ваша точность')}</span><strong><Count to={exact} />%</strong></p>
            <p><span>{t('Точность соперника')}</span><strong>{exactRival === null ? '—' : <><Count to={exactRival} />%</>}</strong></p>
          </div>
          <div className="review-next">
            <button className="btn btn-main btn-big" onClick={() => go(1)}>{t('Смотреть по ходам')}</button>
            {errors.length > 0 && <button className="btn btn-big" onClick={() => go(errors[0])}>{t('К первой ошибке')}</button>}
          </div>
          {star && (
            <section className="moment">
              <Diagram fen={star.after} side={side} marks={[star.from, star.to]} />
              <div>
                <h2>{t('Лучший момент')}</h2>
                <p className="moment-move"><Badge quality={judged[moment.index].quality} silent /><span className="num">{moveNumber(star)}</span> <b><San move={star} /></b></p>
                <p>{nb(MOMENT[moment.why])}</p>
                <p className="moment-links"><button className="btn" onClick={showMoment}><Icon name="start" />{t('Показать')}</button><button className="link" onClick={() => setCard('moment')}>{t('Картинка')}</button></p>
              </div>
            </section>
          )}
          <table className="tally">
            <thead><tr><th scope="col"><span className="sr-only">{t('Качество хода')}</span></th><th scope="col">{t('Вы')}</th><th scope="col">{t('Соперник')}</th></tr></thead>
            <tbody>
              {QUALITIES.filter((q) => count(q, true) + count(q, false)).map((q) => (
                <tr key={q}><th scope="row"><Badge quality={q} silent />{QUALITY[q].name}</th><td>{count(q, true)}</td><td>{count(q, false)}</td></tr>
              ))}
            </tbody>
          </table>
          {saved > 0 && <p className="saved"><span>{nb(t('Ошибки из партии стали задачами: {n}.', { n: saved }))}</span> <a className="btn" href="#/own">{t('Потренировать')}</a></p>}
          {theoryNote}
          <p className="meta">
            <button className="link" onClick={() => setCard('game')}>{t('Карточка партии')}</button>
            {opening && <a href={opening.href}>{nb(opening.name)}</a>}
            {url && <a href={url} target="_blank" rel="noreferrer">{t('Открыть партию на сайте')}</a>}
          </p>
        </>
      )}
      {card && (
        <Suspense fallback={null}>
          <ShareCard
            onClose={() => setCard(null)}
            card={card === 'moment' && star ? {
              title: t('Лучший момент'), big: `${Math.ceil((moment.index + 1) / 2)}${star.color === 'w' ? '.' : '…'} ${star.from}–${star.to}${star.san.match(/[+#]$/)?.[0] ?? ''}`, note: QUALITY[judged[moment.index].quality].name,
              fen: star.after, side, marks: [star.from, star.to],
              facts: [[t('Моя точность'), `${exact}%`], [t('Ходов'), Math.ceil(moves.length / 2)]],
            } : {
              title: opening ? nb(opening.name.split('. ')[0]) : t('Моя партия'), big: `${exact}%`, note: t('точность'),
              fen: moves.at(-1)!.after, side, marks: [moves.at(-1)!.from, moves.at(-1)!.to],
              facts: [[t('Точность соперника'), `${exactRival ?? 0}%`], [t('Ходов'), Math.ceil(moves.length / 2)], [t('Лучших ходов'), count('best', true) + count('great', true) + count('brilliant', true)], [t('Ошибок'), errors.length]],
            }}
          />
        </Suspense>
      )}
    </Screen>
  )
}

/** Число набегает от нуля. Диктору и тестам сразу доступно настоящее. */
function Count({ to }: { to: number }) {
  const [part, setPart] = useState(() => (lively() ? 0 : 1))
  useEffect(() => {
    if (part === 1) return
    const began = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const x = Math.min(1, Math.max(0, now - began) / 900)
      setPart(x)
      if (x < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return <><span className="sr-only">{to}</span><span className="count" aria-hidden="true">{Math.round(to * (1 - (1 - part) ** 3))}</span></>
}

/** Полоска перевеса у доски: светлая часть — шансы белых. */
function Bar({ info, flipped }: { info?: Judged; flipped: boolean }) {
  const white = info?.white ?? 50
  return (
    <div className={`eval-bar${flipped ? ' is-flipped' : ''}`} role="img" aria-label={t('Шансы белых: {n}%', { n: Math.round(white) })}>
      <i style={{ height: `${white}%` }} />
    </div>
  )
}

/** Шансы белых после каждого хода: светлое снизу — белые, тёмное сверху — чёрные. */
function Graph({ moves, judged, at, onGo }: { moves: Move[]; judged: Judged[]; at: number; onGo: (n: number) => void }) {
  const total = moves.length
  const x = (i: number) => (i / total) * 600
  const line = [50, ...judged.map((j) => j.white)].map((v, i) => `${x(i)},${100 - v}`)
  return (
    <div
      className="win-graph" aria-hidden="true"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        onGo(Math.round(((e.clientX - box.left) / box.width) * total))
      }}
    >
      <svg viewBox="0 0 600 100" preserveAspectRatio="none">
        <polygon points={`0,100 ${line.join(' ')} 600,100`} />
        <line x1="0" x2="600" y1="50" y2="50" />
        <line className="now" x1={x(at)} x2={x(at)} y1="0" y2="100" />
      </svg>
      {judged.map((j, i) => NOTABLE.includes(j.quality) && <i key={i} className={`is-${j.quality}`} style={{ left: `${((i + 1) / total) * 100}%`, top: `${Math.max(6, Math.min(94, 100 - j.white))}%` }} />)}
    </div>
  )
}
