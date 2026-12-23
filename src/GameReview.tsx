import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import type { Move } from 'chess.js'
import Badge from './Badge'
import Board from './Board'
import { Icon } from './Icon'
import { San } from './San'
import Screen from './Screen'
import { describe } from './describe'
import { boardKey } from './drawing'
import { team } from './engine'
import { accuracy, judge, leaveOwn, leaveTheory, type Judged } from './gameReview'
import { t } from './i18n'
import { QUALITIES, QUALITY, isBad, isWeak, type Quality } from './quality'
import { addMistakes, mistakeKey, useProgress } from './progress'
import type { Side } from './state'
import { nb } from './text'
import { moveNumber } from './tree'
import { why } from './why'

const ShareCard = lazy(() => import('./ShareCard'))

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
  const [judged, setJudged] = useState<Judged[]>([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [at, setAt] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [card, setCard] = useState(false)
  const theory = useMemo(() => leaveTheory(moves, side), [moves, side])
  const own = useMemo(() => leaveOwn(moves, repertoire[side]), [moves, repertoire, side])
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    let stop = false
    const engines = team()
    setError(false)
    setReady(false)
    judge(moves, engines, (list, done) => {
      if (stop) return
      setJudged(list)
      setReady(done)
    }).catch(() => !stop && setError(true)).finally(engines.close)
    return () => {
      stop = true
      engines.close()
    }
  }, [moves, attempt])

  const go = (n: number) => setAt(Math.max(0, Math.min(moves.length, n)))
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

  return (
    <Screen
      title={title}
      back={{ onClick: onBack, name: backName }}
      board={
        <Board
          fen={move?.after ?? moves[0].before}
          lastMove={move}
          flipped={(side === 'b') !== flipped}
          active={false}
          arrows={info?.reply && isBad(info.quality) ? [{ from: info.reply.from, to: info.reply.to, reply: true }] : []}
          mark={move && info && { square: move.to, quality: info.quality }}
          selected={null}
          onSelect={() => {}}
          onMove={() => false}
        />
      }
      drawId={boardKey(move?.after ?? moves[0].before)}
      controls={
        <>
          <button className="btn btn-icon" aria-label={t('Назад')} disabled={at === 0} onClick={() => go(at - 1)}><Icon name="back" /></button>
          <button className="btn btn-icon" aria-label={t('Вперёд')} disabled={at === moves.length} onClick={() => go(at + 1)}><Icon name="next" /></button>
          <button className={`btn${errors.length ? ' btn-main' : ''}`} disabled={!errors.length} onClick={() => go(next ?? errors[0])}>{at && !next && errors.length ? t('К первой ошибке') : t('Следующая ошибка')}</button>
          <button className="btn btn-icon" aria-label={t('Перевернуть доску')} title={t('Перевернуть доску')} onClick={() => setFlipped((f) => !f)}><Icon name="flip" /></button>
        </>
      }
      side={
        <>
          <Graph judged={judged} total={moves.length} at={at} onGo={go} />
          <ol className="game-moves" ref={list}>
            {moves.map((m, i) => (
              <li key={i} className={m.color === 'b' ? 'is-black' : undefined}>
                {(m.color === 'w' || i === 0) && <span className="num">{moveNumber(m)}</span>}
                <button aria-current={at === i + 1 ? 'step' : undefined} onClick={() => go(i + 1)}>
                  <San move={m} />
                  {judged[i] && <Badge quality={judged[i].quality} />}
                </button>
              </li>
            ))}
          </ol>
        </>
      }
    >
      {error && <p className="down">{t('Движок остановился.')} <button className="link" onClick={() => setAttempt(attempt + 1)}>{t('Повторить')}</button></p>}
      {move ? (
        <div className="note" aria-live="polite">
          <strong><span className="num">{moveNumber(move)}</span> <San move={move} /></strong>
          {info ? (
            <>
              <p className="move-note-head"><Badge quality={info.quality} silent /><b>{QUALITY[info.quality].name}</b>{!mine && <span>{t('ход соперника')}</span>}</p>
              <p>{nb(QUALITY[info.quality].about)} {info.drop >= 5 && nb(t('Шансы упали на {n}%.', { n: Math.round(info.drop) }))}</p>
              {reason && (reason.punish || reason.missed) && <p className="why">{nb([reason.punish, reason.missed].filter(Boolean).join(' '))}</p>}
              {info.reply && isBad(info.quality) && <p>{t('Лучший ответ:')} <b><San move={info.reply} /></b>. {nb(describe(info.reply))}</p>}
              {info.better && <p>{t('Сильнее было')} <b><San move={info.better} /></b>. {nb(describe(info.better))}</p>}
            </>
          ) : (
            !error && <p className="muted">{t('Движок ещё не дошёл до этого хода.')}</p>
          )}
        </div>
      ) : (
        <div className="verdict" aria-live="polite">
          <strong>{ready ? t('Точность {n}%', { n: accuracy(moves, judged, side) ?? 0 }) : t('Разбираем партию')}</strong>
          {ready ? (
            <table className="tally">
              <thead><tr><th scope="col"><span className="sr-only">{t('Качество хода')}</span></th><th scope="col">{t('Вы')}</th><th scope="col">{t('Соперник')}</th></tr></thead>
              <tbody>
                {QUALITIES.filter((q) => count(q, true) + count(q, false)).map((q) => (
                  <tr key={q}><th scope="row"><Badge quality={q} silent />{QUALITY[q].name}</th><td>{count(q, true)}</td><td>{count(q, false)}</td></tr>
                ))}
              </tbody>
            </table>
          ) : (
            <><progress value={judged.length} max={moves.length} aria-label={t('Разбираем партию')} />{judged.length === moves.length && <p>{nb(t('Проверяем ошибки ещё раз, глубже.'))}</p>}</>
          )}
          {saved > 0 && <p className="saved"><span>{nb(t('Ошибки из партии стали задачами: {n}.', { n: saved }))}</span> <a className="btn" href="#/own">{t('Потренировать')}</a></p>}
        </div>
      )}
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
        <p className="meta">
          {ready && <button className="link" onClick={() => setCard(true)}>{t('Карточка партии')}</button>}
          {opening && <a href={opening.href}>{nb(opening.name)}</a>}
          {url && <a href={url} target="_blank" rel="noreferrer">{t('Открыть партию на сайте')}</a>}
        </p>
      </div>
      {card && (
        <Suspense fallback={null}>
          <ShareCard
            onClose={() => setCard(false)}
            card={{
              title: opening ? nb(opening.name.split('. ')[0]) : t('Моя партия'), big: `${accuracy(moves, judged, side) ?? 0}%`, note: t('точность'),
              fen: moves.at(-1)!.after, side, marks: [moves.at(-1)!.from, moves.at(-1)!.to],
              facts: [[t('Точность соперника'), `${accuracy(moves, judged, side === 'w' ? 'b' : 'w') ?? 0}%`], [t('Ходов'), Math.ceil(moves.length / 2)], [t('Лучших ходов'), count('best', true) + count('great', true) + count('brilliant', true)], [t('Ошибок'), errors.length]],
            }}
          />
        </Suspense>
      )}
    </Screen>
  )
}

/** Шансы белых после каждого хода: светлое снизу — белые, тёмное сверху — чёрные. */
function Graph({ judged, total, at, onGo }: { judged: Judged[]; total: number; at: number; onGo: (n: number) => void }) {
  const x = (i: number) => (i / total) * 600
  const points = [50, ...judged.map((j) => j.white)].map((v, i) => `${x(i)},${100 - v}`)
  return (
    <svg
      className="win-graph" viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        onGo(Math.round(((e.clientX - box.left) / box.width) * total))
      }}
    >
      <polygon points={`0,100 ${points.join(' ')} ${x(judged.length)},100`} />
      <line x1="0" x2="600" y1="50" y2="50" />
      <line className="now" x1={x(at)} x2={x(at)} y1="0" y2="100" />
    </svg>
  )
}
