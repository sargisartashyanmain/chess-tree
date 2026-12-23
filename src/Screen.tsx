import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { Icon } from './Icon'
import { Mood, Sign } from './Mood'
import { COLORS, erase, setColor, setPencil, useDrawing, type Color } from './drawing'
import { HEAT, HeatContext, setHeat, useHeat } from './heat'
import { t } from './i18n'
import { setLook, useLook } from './look'
import type { Temper } from './temper'

interface Props {
  title: string
  back: { name: string; href?: string; onClick?: () => void }
  board: ReactNode
  /** Какой позиции принадлежат рисунки на доске. */
  drawId: string
  /** Кнопки под доской. */
  controls: ReactNode
  /** Задание или пояснение: на телефоне стоит сразу под доской. */
  children: ReactNode
  /** Всё, что прокручивается: дерево, ответы, конспект. */
  side: ReactNode
  /** Характер дебюта: его знак и цвет окрашивают экран. */
  temper?: Temper
  /** Можно ли включить карту полей. */
  heat?: boolean
}

/** Общий экран с доской: слева крупная доска, справа задание и дерево. */
export default function Screen({ title, back, board, drawId, controls, children, side, temper, heat = true }: Props) {
  const { on, color, shapes } = useDrawing()
  const warm = useHeat() && heat
  const solid = useLook().view === 'solid'
  useEffect(() => () => setPencil(false), [])
  const names: Record<Color, string> = { green: t('Зелёный'), red: t('Красный'), blue: t('Синий'), yellow: t('Жёлтый') }

  return (
    <main className={`screen${temper ? ' has-temper' : ''}`} style={temper && ({ '--hue': temper.hue } as CSSProperties)}>
      <header className="screen-head">
        {back.href ? <a className="back" href={back.href}><Icon name="back" />{back.name}</a> : <button className="back" onClick={back.onClick}><Icon name="back" />{back.name}</button>}
        <div className="screen-title">
          {temper && <Sign temper={temper} />}
          <h1>{title}</h1>
          <button className="tool" aria-pressed={solid} aria-label={t('Объёмная доска')} title={t('Объёмная доска')} onClick={() => setLook({ view: solid ? 'flat' : 'solid' })}><Icon name="solid" /></button>
          {heat && <button className="tool" aria-pressed={warm} aria-label={t('Карта полей')} title={t('Карта полей: кто какие поля держит')} onClick={() => setHeat(!warm)}><Icon name="heat" /></button>}
        </div>
        {temper && <Mood temper={temper} />}
      </header>
      <section className="stage" aria-label={t('Доска')}>
        <HeatContext value={warm}>{board}</HeatContext>
        {on ? (
          <div className="controls palette" role="group" aria-label={t('Рисование на доске')}>
            {(Object.keys(COLORS) as Color[]).map((c) => (
              <button key={c} className="swatch" aria-pressed={c === color} aria-label={names[c]} title={names[c]} style={{ color: COLORS[c] }} onClick={() => setColor(c)} />
            ))}
            <button className="btn" disabled={!shapes[drawId]?.length} onClick={() => erase(drawId)}>{t('Стереть')}</button>
            <button className="btn btn-main" onClick={() => setPencil(false)}>{t('Готово')}</button>
          </div>
        ) : (
          <div className="controls">
            {controls}
            <button className="btn btn-icon" aria-label={t('Рисовать на доске')} title={t('Рисовать на доске. Быстрее — правой кнопкой мыши')} onClick={() => setPencil(true)}><Icon name="pencil" /></button>
          </div>
        )}
        {on && <p className="draw-help">{t('Проведите от поля к полю — будет стрелка, нажмите на поле — кружок. Повторите, чтобы стереть.')}</p>}
        {warm && !on && (
          <p className="draw-help heat-help">
            {([['w', t('держат белые')], ['b', t('держат чёрные')], ['even', t('поровну')]] as const).map(([key, name]) => <span key={key}><i style={{ background: `rgb(${HEAT[key]})` }} />{name}</span>)}
            <span>{t('Число — перевес в фигурах')}</span>
          </p>
        )}
      </section>
      <section className="task">{children}</section>
      <section className="side" aria-label={t('Ходы')}>{side}</section>
    </main>
  )
}
