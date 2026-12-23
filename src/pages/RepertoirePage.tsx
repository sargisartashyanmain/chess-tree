import { useEffect, useMemo, useState } from 'react'
import type { Move } from 'chess.js'
import Board from '../Board'
import { Icon } from '../Icon'
import MoveTree from '../MoveTree'
import { San } from '../San'
import Screen from '../Screen'
import { download } from '../download'
import { boardKey } from '../drawing'
import { ownRecall, type Recall } from '../due'
import { goToTrail } from '../game'
import { t } from '../i18n'
import { LESSONS } from '../lessons'
import { getProgress, setRepertoire, useProgress } from '../progress'
import { LIMIT, addLine, leaves, parsePgn, pathMoves, pathOf, removeLine, toGame, toPgn } from '../repertoire'
import { dayKey } from '../schedule'
import type { Side } from '../state'
import { nb } from '../text'
import { moveNumber } from '../tree'
import { RecallBoard } from './Review'

/** Свои варианты: ход на доске сразу попадает в дерево. */
export default function RepertoirePage({ route: [, id] }: { route: string[] }) {
  const side: Side = id === 'b' ? 'b' : 'w'
  const { repertoire } = useProgress()
  const own = repertoire[side]
  const [trail, setTrail] = useState<Move[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [hover, setHover] = useState<Move[] | null>(null)
  const [message, setMessage] = useState('')
  const [recall, setRecall] = useState<{ item: Recall; no: number } | null>(null)
  const tree = useMemo(() => toGame(own), [own])
  const game = useMemo(() => goToTrail(tree, trail), [tree, trail])
  const path = pathOf(trail)
  const last = trail.at(-1)
  const next = game.nodes[path]?.next
  const lines = leaves(own)
  const size = Object.keys(own).length
  const openings = Object.values(LESSONS).filter((l) => l.section === 'gambits' && l.chapters[0].side === side)

  const save = (moves: typeof own) => setRepertoire(side, moves)
  function go(to: Move[]) {
    if (!(pathOf(to) in own) && to.length) {
      if (size >= LIMIT) return setMessage(t('В репертуаре уже {n} ходов, это предел.', { n: LIMIT }))
      save(addLine(own, to))
    }
    setMessage('')
    setTrail(to)
    setHover(null)
  }
  const forward = () => next && setTrail(pathMoves(next))
  function train(no = recall ? recall.no + 1 : 0) {
    // Сначала то, что ещё не повторяли или пора повторить.
    const { reviews } = getProgress()
    const due = (p: string) => reviews[`my:${side}:${p}`]?.due ?? ''
    const [first] = lines.filter((p) => pathMoves(p).some((m) => m.color === side)).sort((a, b) => due(a).localeCompare(due(b)))
    if (first) setRecall({ item: ownRecall(getProgress(), side, first, t('Мой репертуар')), no })
  }

  async function load(file: File | undefined) {
    if (!file) return
    const { moves, bad } = parsePgn(await file.text())
    const n = Object.keys(moves).length
    if (!n) return setMessage(t('В файле нет ходов, которые можно прочитать.'))
    const merged = { ...own }
    for (const [k, note] of Object.entries(moves)) merged[k] = merged[k] || note
    const all = Object.keys(merged)
    if (all.length > LIMIT) return setMessage(t('Слишком много ходов: помещается {n}.', { n: LIMIT }))
    save(merged)
    setTrail([])
    setMessage(bad ? t('Добавлено ходов: {n}. Ветку с ходом {move} прочитать не удалось.', { n: all.length - size, move: bad }) : t('Добавлено ходов: {n}.', { n: all.length - size }))
  }

  useEffect(() => {
    if (recall) return
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowLeft') setTrail(trail.slice(0, -1))
      else if (e.key === 'ArrowRight') forward()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [trail, next, recall])

  if (recall)
    return (
      <RecallBoard
        key={recall.no}
        recall={recall.item}
        back={{ name: t('Мой репертуар'), onClick: () => setRecall(null) }}
        onSource={() => setRecall(null)}
        onRetry={() => setRecall({ ...recall, no: recall.no + 1 })}
        next={<button className="btn btn-main" onClick={() => train()}>{t('Следующий вариант')}</button>}
      />
    )

  const ahead = hover && hover.length === trail.length + 1 && trail.every((m, i) => hover[i].lan === m.lan) ? [hover.at(-1)!] : []
  return (
    <Screen
      title={t('Мой репертуар')}
      back={{ href: '#/gambits', name: t('Дебюты') }}
      board={<Board fen={last?.after ?? game.fen} lastMove={last} flipped={side === 'b'} selected={selected} onSelect={setSelected} onMove={(m) => go([...trail, m])} arrows={ahead} />}
      drawId={boardKey(last?.after ?? game.fen)}
      controls={
        <>
          <button className="btn" disabled={!trail.length} onClick={() => setTrail(trail.slice(0, -1))}><Icon name="back" />{t('Назад')}</button>
          <button className="btn" disabled={!next} onClick={forward}>{t('Вперёд')}<Icon name="next" /></button>
          <button className="btn btn-main" disabled={!lines.length} onClick={() => train(0)}>{t('Проверить себя')}</button>
        </>
      }
      side={
        <>
          <div className="own-tools">
            <label className="btn">{t('Загрузить PGN')}<input className="sr-only" type="file" accept=".pgn,.txt" onChange={(e) => { load(e.target.files?.[0]); e.target.value = '' }} /></label>
            <button className="btn" disabled={!size} onClick={() => download(`repertoire-${side === 'w' ? 'white' : 'black'}-${dayKey()}.pgn`, toPgn(own, side), 'application/x-chess-pgn')}>{t('Сохранить PGN')}</button>
            <select
              aria-label={t('Добавить дебют с сайта')}
              value=""
              onChange={(e) => {
                const l = LESSONS[e.target.value]
                const moves = l.chapters.reduce((o, c) => addLine(o, c.moves, c.notes), own)
                save(moves)
                setMessage(t('Добавлено ходов: {n}.', { n: Object.keys(moves).length - size }))
              }}
            >
              <option value="" disabled>{t('Добавить дебют с сайта')}</option>
              {openings.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <MoveTree game={game} onPlay={go} onHover={setHover} />
        </>
      }
    >
      <div className="tabs" role="group" aria-label={t('Ваш цвет')}>
        <a href="#/repertoire/w" aria-current={side === 'w' ? 'page' : undefined}>{t('За белых')}</a>
        <a href="#/repertoire/b" aria-current={side === 'b' ? 'page' : undefined}>{t('За чёрных')}</a>
      </div>
      {message && <p role="status">{nb(message)}</p>}
      {last ? (
        <div className="own-move">
          <strong><span className="num">{moveNumber(last)}</span> <San move={last} /></strong>
          <textarea
            key={path}
            aria-label={t('Заметка к ходу')}
            placeholder={t('Заметка к ходу: зачем он и что дальше')}
            rows={3}
            maxLength={2000}
            defaultValue={own[path]}
            onChange={(e) => path in own && save({ ...own, [path]: e.target.value.replace(/[{}]/g, '') })}
          />
          <button className="link" onClick={() => {
            const n = size - Object.keys(removeLine(own, path)).length
            if (n > 1 && !window.confirm(t('Удалить этот ход и всё, что после него? Ходов: {n}.', { n }))) return
            save(removeLine(own, path))
            setTrail(trail.slice(0, -1))
          }}>{t('Удалить ход')}</button>
        </div>
      ) : (
        <p>{nb(size ? t('Ходы на доске добавляются в дерево. К каждому можно написать заметку.') : t('Здесь пока пусто. Сделайте ходы на доске, загрузите PGN или добавьте готовый дебют с сайта.'))}</p>
      )}
    </Screen>
  )
}
