import { useEffect, useMemo, useRef, useState } from 'react'
import Diagram from '../Diagram'
import { Icon } from '../Icon'
import { San } from '../San'
import { GAMBITS } from '../data/gambits'
import { OPENINGS } from '../data/openings'
import { t } from '../i18n'
import { LESSONS, chapterKey, diagram, type Lesson } from '../lessons'
import { NODE_H, openingMap, type MapNode } from '../openingMap'
import { useProgress } from '../progress'
import { href } from '../router'
import { nb } from '../text'
import { moveNumber } from '../tree'

/** Карта дебюта: весь репертуар на одном листе и то, что в нём уже изучено. */
export default function MapPage({ lesson }: { lesson: Lesson }) {
  const { lessons } = useProgress()
  const { nodes, width, height } = useMemo(() => openingMap(lesson.chapters), [lesson])
  const [focus, setFocus] = useState<MapNode | null>(null)
  const pane = useRef<HTMLDivElement>(null)
  const done = (n: MapNode) => n.through.every((c) => lessons[chapterKey(lesson, c)])
  const started = (n: MapNode) => n.through.some((c) => lessons[chapterKey(lesson, c)])
  const known = lesson.chapters.filter((c) => lessons[chapterKey(lesson, c)]).length
  const next = lesson.chapters.find((c) => !lessons[chapterKey(lesson, c)])

  // Начинаем с середины по высоте: там общий ствол.
  useEffect(() => {
    const el = pane.current
    if (el) el.scrollTo({ top: nodes[0].y - el.clientHeight / 2, left: 0 })
  }, [nodes])

  // Карту можно таскать мышью, как обычную.
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const picture = diagram(lesson)
  const last = focus?.trail.at(-1)
  const note = focus && last ? focus.through[0].notes[focus.trail.length - 1] : null
  const lit = new Set<MapNode>()
  for (let n = focus; n; n = n.parent) lit.add(n)

  return (
    <main className="map-page">
      <header className="map-head">
        <a className="back" href={href('gambits', lesson.id)}><Icon name="back" />{t('К уроку')}</a>
        <h1>{t('Карта дебюта')}</h1>
        <label>
          <span className="sr-only">{t('Дебют')}</span>
          <select value={lesson.id} onChange={(e) => (location.hash = href('gambits', e.target.value, 'map'))}>
            {[...OPENINGS, ...GAMBITS].map((g) => <option key={g.id} value={g.id}>{LESSONS[g.id].name}</option>)}
          </select>
        </label>
        <p className="map-count">{t('изучено {done} из {total}', { done: known, total: lesson.chapters.length })}</p>
        {next && <a className="btn btn-main" href={href('gambits', lesson.id, next.id)}>{t('Следующий неизученный')}</a>}
      </header>
      <div
        className="map-pane"
        ref={pane}
        tabIndex={0}
        aria-label={t('Все варианты дебюта')}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || e.button !== 0 || (e.target as Element).closest('a')) return
          drag.current = { x: e.clientX, y: e.clientY, left: pane.current!.scrollLeft, top: pane.current!.scrollTop }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (d) pane.current!.scrollTo(d.left - e.clientX + d.x, d.top - e.clientY + d.y)
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <div className="map-canvas" style={{ width, height }}>
          <svg width={width} height={height} aria-hidden="true">
            {nodes.filter((n) => n.parent).map((n) => {
              const x1 = n.parent!.x + n.parent!.w
              const mid = (x1 + n.x) / 2
              return <path key={n.id} className={`${started(n) ? 'is-on' : ''}${lit.has(n) ? ' is-lit' : ''}`} d={`M${x1} ${n.parent!.y}C${mid} ${n.parent!.y} ${mid} ${n.y} ${n.x} ${n.y}`} />
            })}
          </svg>
          {nodes.map((n) => {
            const style = { left: n.x, top: n.y, width: n.w, minHeight: n.leaf ? undefined : NODE_H }
            const show = { onMouseEnter: () => setFocus(n), onFocus: () => setFocus(n) }
            const line = <span className="map-moves">{n.moves.map((m, i) => <San key={i} move={m} />)}</span>
            const state = `${done(n) ? ' is-done' : ''}${lit.has(n) ? ' is-lit' : ''}`
            return n.leaf ? (
              <a key={n.id} className={`map-leaf${state}${n.leaf === next ? ' is-next' : ''}`} style={style} href={href('gambits', lesson.id, n.leaf.id)} {...show}>
                <b>{nb(n.leaf.name)}</b>
                {line}
                {done(n) && <span className="sr-only">{t('изучено')}</span>}
              </a>
            ) : (
              <span key={n.id} className={`map-node${state}`} style={style} {...show}>{line}</span>
            )
          })}
        </div>
      </div>
      <aside className="map-peek">
        <Diagram fen={last?.after ?? picture.fen} side={picture.side} marks={last ? [last.from, last.to] : []} />
        {last ? (
          <div>
            <b>{moveNumber(last)} <San move={last} /></b>
            <p>{nb(note ?? '')}</p>
          </div>
        ) : (
          <div>
            <b>{lesson.name}</b>
            <p>{nb(t('Наведите на узел, чтобы увидеть позицию. Нажмите на вариант, чтобы открыть его в уроке.'))}</p>
          </div>
        )}
      </aside>
    </main>
  )
}
