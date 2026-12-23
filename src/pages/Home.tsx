import { Suspense, lazy, useEffect } from 'react'
import Flame from '../Flame'
import type { Feeling } from '../Mascot'
import { Buddy } from '../Rostok'
import { longAway } from '../growth'
import { measure } from '../path'
import { tourDone } from '../tour'
import { Icon, type IconName } from '../Icon'
import LiveGame from '../LiveGame'
import { usePieces } from '../pieces'
import { ENDGAMES } from '../data/endgames'
import { GAMBITS } from '../data/gambits'
import { OPENINGS } from '../data/openings'
import { STAGES, stageFor } from '../data/roadmap'
import { ENDGAME, MIDDLEGAME } from '../data/themes'
import { LESSONS, solved, studied } from '../lessons'
import { useProgress } from '../progress'
import { dailyPlan } from '../plan'
import { dayKey, streak } from '../schedule'
import { phaseOf } from '../seasons'
import { useHoliday } from '../Festive'
import { days } from './Stats'
import { PUZZLES, byTheme } from '../puzzles'
import { href } from '../router'
import { nb } from '../text'
import { Cards } from './lists'
import { t } from '../i18n'

const modes: [string, IconName, string, string][] = [
  ['#/play', 'play', t('Партия с компьютером'), t('Соперник вашего уровня, после партии разбор')],
  ['#/friend', 'friend', t('Игра с другом'), t('По ссылке, без регистрации')],
  ['#/games', 'games', t('Разбор своих партий'), t('С Lichess, Chess.com или из файла')],
  ['#/puzzles/blitz', 'clock', t('Задачи на время'), t('Сколько решите за 3 минуты')],
  ['#/vision', 'eye', t('Зрение доски'), t('Координаты, шахи и взятия, игра вслепую')],
  ['#/repertoire', 'tree', t('Мой репертуар'), t('Свои варианты и заметки, импорт PGN')],
  ['#/classics', 'scene', t('Великие партии'), t('Пять партий, которые помнят до сих пор')],
  ['#/me', 'garden', t('Мой сад'), t('Сад, альбом наклеек и календарь')],
  ['#/me/story', 'story', t('Моя неделя'), t('Итоги последних семи дней')],
]

const Tour = lazy(() => import('../Tour'))

export default function Home({ route }: { route: string[] }) {
  const p = useProgress()
  const pieces = usePieces()
  const holiday = useHoliday()
  const failed = PUZZLES.filter((x) => p.puzzles[x.id] === 'fail').length
  const right = PUZZLES.filter((x) => p.puzzles[x.id] === 'ok').length
  const started = p.rated > 0 || Object.keys(p.lessons).length > 0 || Object.keys(p.endgames).length > 0 || Object.keys(p.days).length > 0

  const sections = [
    { to: 'gambits', name: t('Дебюты'), all: t('Все дебюты'), ids: [...GAMBITS, ...OPENINGS].map((g) => g.id) },
    { to: 'middlegame', name: t('Миттельшпиль'), all: t('Все приёмы'), ids: MIDDLEGAME.map((t) => t.id) },
    { to: 'endgame', name: t('Эндшпиль'), all: t('Все окончания'), ids: [...ENDGAMES.map((e) => e.id), ...ENDGAME.map((t) => t.id)] },
  ].map((s) => {
    const unfinished = (id: string) => {
      const l = LESSONS[id]
      return studied(p, id) < l.keys.length || (l.tasks ? solved(p, l.tasks) < byTheme(l.tasks).length : !p.endgames[id])
    }
    const total = s.ids.reduce((n, id) => n + LESSONS[id].keys.length, 0)
    return { ...s, total, done: s.ids.reduce((n, id) => n + studied(p, id), 0), next: [...s.ids.filter(unfinished), ...s.ids.filter((id) => !unfinished(id))].slice(0, 3) }
  })

  // Продолжаем начатый урок, а если такого нет — первый неизученный.
  const ids = sections.flatMap((s) => s.ids)
  const open = ids.filter((id) => studied(p, id) < LESSONS[id].keys.length)
  const lesson = LESSONS[open.find((id) => studied(p, id) > 0) ?? open[0] ?? ids[0]]

  const plan = dailyPlan(p)
  const left = plan.filter((x) => x.done < x.goal)
  const row = streak(p.days, dayKey())
  const today = Boolean(p.days[dayKey()])
  useEffect(() => void measure(p), [p])
  const [feeling, words]: [Feeling, string] = !started
    ? ['happy', t('Привет! Я Росток. Вы учитесь, а я расту.')]
    : longAway(p)
      ? ['sad', t('Давно не виделись! Решите одну задачу, и мои листья снова станут зелёными.')]
      : !left.length
        ? ['happy', t('Всё готово! Сегодня мы оба подросли.')]
        : today
          ? ['happy', t('Хорошо идёт! Дальше: {name}.', { name: left[0].name[0].toLowerCase() + left[0].name.slice(1) })]
          : ['calm', holiday === 'newyear' ? t('С Новым годом! Начнём с одной задачи?') : { morning: t('Доброе утро! Начнём с малого, а дальше пойдёт само.'), day: t('Добрый день! Начнём с малого, а дальше пойдёт само.'), evening: t('Добрый вечер! Хватит и пятнадцати минут.'), night: t('Поздно уже! Одна задача, и отдыхать.') }[phaseOf()]]

  return (
    <main className="page home">
      <section className="hero">
        <div>
          <Buddy feeling={feeling}>
            <p>{nb(words)}</p>
            {!started && !tourDone() && <a href="#/tour">{t('Показать сайт за полминуты')}</a>}
          </Buddy>
          {started ? (
            <>
              <h1>{left.length ? t('План на сегодня') : t('План на сегодня выполнен')}</h1>
              <p className="lead">
                {left.length ? nb(t('Минут на 15.')) : nb(t('Можно заниматься дальше или вернуться завтра.'))}{' '}
                {row > 0 && <span className="with-flame"><Flame days={row} lit={today} />{nb(`${t('Занимаетесь подряд:')} ${days(row)}.`)}</span>}
              </p>
              <ol className="plan">
                {plan.map((x) => {
                  const done = x.done >= x.goal
                  return (
                    <li key={x.id}>
                      <a href={x.href} className={done ? 'is-done' : x === left[0] ? 'is-next' : undefined}>
                        <span className="plan-mark" aria-hidden="true">{done && <Icon name="check" />}</span>
                        <span><b>{x.name}</b>{nb(x.detail)}</span>
                        <small>{done ? t('готово') : t('{done} из {total}', { done: x.done, total: x.goal })}</small>
                      </a>
                    </li>
                  )
                })}
              </ol>
            </>
          ) : (
            <>
              <h1>{t('Шахматы ход за ходом')}</h1>
              <p className="lead">{nb(t('Каждый ход урока показан и объяснён. Дальше — задачи из настоящих партий и окончания против компьютера.'))}</p>
              <div className="hero-links">
                <a className="btn btn-main btn-big" href={href(lesson.section, lesson.id)}>{t('Начать')}: {lesson.name}</a>
                <a className="btn btn-big" href={href('test')}>{t('Узнать свой рейтинг')}</a>
              </div>
            </>
          )}
          <p className="meta">
            <span>{t('Решено задач: {done} из {total}', { done: right, total: PUZZLES.length })}</span>
            {failed > 0 && <a href={href('mistakes')}>{t('Повторить ошибки: {n}', { n: failed })}</a>}
            {Object.keys(p.mistakes).length > 0 && <a href={href('own')}>{t('Ошибки из своих партий')}</a>}
            <a href={href('stats')}>{t('Мои результаты')}</a>
          </p>
        </div>
        <LiveGame />
      </section>

      <ul className="modes">
        {modes.map(([to, icon, name, text]) => (
          <li key={to}><a href={to}><Icon name={icon} /><span><b>{name}</b>{nb(text)}</span></a></li>
        ))}
      </ul>

      <a className="home-road" href={href('roadmap')}>
        <span><b>{t('Путь шахматиста')}</b>{nb(t(stageFor(p.rating).text))}</span>
        <ol>{STAGES.map((s) => <li key={s.id} aria-current={(p.test || p.rated > 0) && s === stageFor(p.rating) ? 'step' : undefined}>{pieces[`w${s.piece}`]()}<span><b>{t(s.name)}</b> {s.range}</span></li>)}</ol>
      </a>

      {sections.map((s) => (
        <section key={s.to}>
          <header className="section-head">
            <h2>{s.name}</h2>
            <span>{t('изучено {done} из {total}', { done: s.done, total: s.total })}</span>
            <a href={href(s.to)}>{s.all}</a>
          </header>
          <Cards ids={s.next} />
        </section>
      ))}

      <p className="meta footer">
        <span>{nb(t('Прогресс хранится в этом браузере.'))}</span>
        <a href={href('stats')}>{t('Перенести или установить на телефон')}</a>
      </p>
      {route[0] === 'tour' && <Suspense fallback={null}><Tour onClose={() => { if (location.hash === '#/tour') location.hash = '#/' }} /></Suspense>}
    </main>
  )
}
