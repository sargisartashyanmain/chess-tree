import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Mascot from './Mascot'
import { t } from './i18n'
import { nb } from './text'
import { finishTour } from './tour'

const STEPS: [string, string, string][] = [
  ['a[href="#/gambits"]', t('Здесь уроки'), t('Дебюты, миттельшпиль и эндшпиль. Каждый ход показан и объяснён.')],
  ['a[href="#/puzzles"]', t('Здесь задачи'), t('Позиции из настоящих партий. Сложность подстраивается под вас.')],
  ['a[href="#/play"]', t('Здесь играют'), t('Семь соперников с разным характером. После партии можно открыть разбор.')],
  ['a[href="#/roadmap"]', t('Здесь ваш путь'), t('Он подскажет, что учить дальше: от первых правил до мастерства.')],
]
const PAD = 6

/** Знакомство с сайтом: Росток по очереди подсвечивает главные места. */
export default function Tour({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(0)
  const [spot, setSpot] = useState<DOMRect | null>(null)
  const last = step === STEPS.length

  useEffect(() => {
    dialog.current?.showModal()
    finishTour()
  }, [])
  // На телефоне часть ссылок в шапке спрятана: берём первую видимую.
  useLayoutEffect(() => {
    if (last) return setSpot(null)
    const target = [...document.querySelectorAll<HTMLElement>(STEPS[step][0])].find((x) => x.offsetWidth > 0 && !x.closest('dialog'))
    const measure = () => setSpot(target?.getBoundingClientRect() ?? null)
    target?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [step])

  const above = spot !== null && (spot.top + spot.bottom) / 2 > window.innerHeight / 2
  const place = !spot ? undefined : above ? { bottom: window.innerHeight - spot.top + 20 } : { top: spot.bottom + 20 }
  const close = () => dialog.current?.close()
  return (
    <dialog className="tour" ref={dialog} onClose={onClose} aria-labelledby="tour-title">
      {spot && <i className="tour-spot" style={{ left: spot.left - PAD, top: spot.top - PAD, width: spot.width + PAD * 2, height: spot.height + PAD * 2 }} />}
      <div className={`tour-card${spot ? '' : ' is-middle'}`} style={place}>
        <span className="rostok"><Mascot feeling={last ? 'happy' : 'calm'} /></span>
        <div>
          <h2 id="tour-title" aria-live="polite">{last ? t('Вот и всё') : STEPS[step][1]}</h2>
          <p>{nb(last ? t('Начните с короткого теста: он подберёт задачи под ваш уровень. А я буду расти вместе с вами.') : STEPS[step][2])}</p>
          <div className="tour-links">
            {last ? (
              <>
                <a className="btn btn-main" href="#/test">{t('Узнать свой рейтинг')}</a>
                <button className="btn" onClick={close}>{t('Осмотреться')}</button>
              </>
            ) : (
              <>
                <button className="btn btn-main" autoFocus onClick={() => setStep(step + 1)}>{t('Дальше')}</button>
                <button className="btn" onClick={close}>{t('Закрыть')}</button>
                <small>{t('{done} из {total}', { done: step + 1, total: STEPS.length })}</small>
              </>
            )}
          </div>
        </div>
      </div>
    </dialog>
  )
}
