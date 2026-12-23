import { useEffect, type ReactNode } from 'react'
import { Icon } from './Icon'
import { COLORS, erase, setColor, setPencil, useDrawing, type Color } from './drawing'
import { t } from './i18n'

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
}

/** Общий экран с доской: слева крупная доска, справа задание и дерево. */
export default function Screen({ title, back, board, drawId, controls, children, side }: Props) {
  const { on, color, shapes } = useDrawing()
  useEffect(() => () => setPencil(false), [])
  const names: Record<Color, string> = { green: t('Зелёный'), red: t('Красный'), blue: t('Синий'), yellow: t('Жёлтый') }

  return (
    <main className="screen">
      <header className="screen-head">
        {back.href ? <a className="back" href={back.href}><Icon name="back" />{back.name}</a> : <button className="back" onClick={back.onClick}><Icon name="back" />{back.name}</button>}
        <h1>{title}</h1>
      </header>
      <section className="stage" aria-label={t('Доска')}>
        {board}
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
      </section>
      <section className="task">{children}</section>
      <section className="side" aria-label={t('Ходы')}>{side}</section>
    </main>
  )
}
