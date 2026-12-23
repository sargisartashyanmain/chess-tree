import { useState } from 'react'
import InstallApp from '../InstallApp'
import RatingChart from '../RatingChart'
import { dueItems } from '../due'
import { download } from '../download'
import { t } from '../i18n'
import { getProgress, replaceProgress, resetProgress, useProgress } from '../progress'
import { dayKey, streak } from '../schedule'
import { fromFile, toFile, type Progress } from '../state'
import { nb, plural } from '../text'
import { ENOUGH, themeStats, weakThemes } from '../themeStats'

const count = (o: object) => Object.keys(o).length

export default function Stats() {
  const p = useProgress()
  const points = Object.entries(p.days).filter(([, d]) => d.rating > 0).map(([day, d]) => ({ day, rating: d.rating })).sort((a, b) => a.day.localeCompare(b.day))
  const themes = themeStats(p)
  const weak = weakThemes(p)
  const row = streak(p.days, dayKey())
  const solved = Object.values(p.puzzles).filter((x) => x === 'ok').length
  const wins = p.games.filter((g) => g.result === 'win').length
  const facts: [string, string | number, string][] = [
    [t('Дней подряд'), row, ''],
    [t('Решено верно'), t('{done} из {total}', { done: solved, total: count(p.puzzles) }), '#/puzzles'],
    [t('Изучено вариантов и примеров'), count(p.lessons), '#/gambits'],
    [t('Ждут повторения'), dueItems(p).length, '#/review'],
    [t('Рекорд за 3 минуты'), p.blitz, '#/puzzles/blitz'],
    [t('Побед над компьютером'), t('{done} из {total}', { done: wins, total: p.games.length }), '#/play'],
  ]

  return (
    <main className="page stats">
      <h1>{t('Мои результаты')}</h1>
      <div className="stats-top">
        <section>
          <h2>{t('Рейтинг по задачам')}</h2>
          {points.length > 1 ? (
            <RatingChart points={points} />
          ) : (
            <p className="lead">{nb(t('Сейчас {rating}. График появится после двух дней занятий.', { rating: p.rating }))}</p>
          )}
          <p className="meta"><a href="#/test">{p.test ? t('Пройти тест рейтинга ещё раз') : t('Узнать свой рейтинг')}</a></p>
        </section>
        <dl className="facts">
          {facts.map(([name, value, to]) => (
            <div key={name}><dt>{to ? <a href={to}>{name}</a> : name}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      </div>

      <h2>{t('Сильные и слабые темы')}</h2>
      {themes.length === 0 ? (
        <p className="lead">{nb(t('Решите несколько задач, и здесь появится доля верных ответов по каждой теме.'))}</p>
      ) : (
        <>
          {weak.length > 0 ? (
            <p className="weak"><span>{nb(`${t('Слабее всего:')} ${weak.map((s) => s.name).join(', ')}.`)}</span><a className="btn btn-main" href="#/puzzles/weak">{t('Потренировать слабое')}</a></p>
          ) : (
            <p className="lead">{nb(t('Слабых тем пока не видно. Судим по темам, где решено хотя бы {n} задачи.', { n: ENOUGH }))}</p>
          )}
          <table className="themes">
            <thead><tr><th>{t('Тема')}</th><th>{t('Верно')}</th><th>{t('Доля')}</th></tr></thead>
            <tbody>
              {themes.map((s) => (
                <tr key={s.id}>
                  <th><a href={s.lesson}>{s.name}</a></th>
                  <td>{t('{done} из {total}', { done: s.ok, total: s.total })}</td>
                  <td><span className="share"><i style={{ width: `${(s.ok / s.total) * 100}%` }} /></span>{Math.round((s.ok / s.total) * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <Transfer />
      <InstallApp />
    </main>
  )
}

/** Перенос на другое устройство: сохранить файл здесь, открыть там. */
function Transfer() {
  const [found, setFound] = useState<Progress | null>(null)
  const [message, setMessage] = useState('')

  async function read(file: File | undefined) {
    setMessage('')
    setFound(null)
    if (!file) return
    const next = file.size < 5e6 ? fromFile(await file.text()) : null
    if (next) setFound(next)
    else setMessage(t('Это не файл прогресса с этого сайта. Нужен файл chess-progress.json, который сохраняет кнопка «Сохранить в файл».'))
  }

  return (
    <section>
      <h2>{t('Перенос на другое устройство')}</h2>
      <p className="lead">{nb(t('Прогресс хранится в этом браузере. Сохраните его в файл, перешлите файл себе и откройте на другом устройстве.'))}</p>
      <div className="hero-links">
        <button className="btn btn-main" onClick={() => download(`chess-progress-${dayKey()}.json`, toFile(getProgress()), 'application/json')}>{t('Сохранить в файл')}</button>
        <label className="btn">{t('Открыть файл')}<input className="sr-only" type="file" accept=".json,application/json" onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} /></label>
        <button className="btn" onClick={() => window.confirm(t('Стереть рейтинг и весь прогресс? Вернуть их не получится.')) && resetProgress()}>{t('Стереть прогресс')}</button>
      </div>
      <div aria-live="polite">
        {message && <p className="down">{nb(message)}</p>}
        {found && (
          <div className="found">
            <p>
              {nb(t('В файле: рейтинг {rating}, задач {puzzles}, изучено {lessons}. Он заменит то, что есть в этом браузере.', { rating: found.rating, puzzles: count(found.puzzles), lessons: count(found.lessons) }))}
            </p>
            <button className="btn btn-main" onClick={() => { replaceProgress(found); setFound(null); setMessage('') }}>{t('Заменить прогресс')}</button>
            <button className="btn" onClick={() => setFound(null)}>{t('Отмена')}</button>
          </div>
        )}
      </div>
    </section>
  )
}

export const days = (n: number) => `${n} ${plural(n, 'день', 'дня', 'дней')}`
