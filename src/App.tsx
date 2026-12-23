import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { startLook } from './look'
import { LANGS, lang, setLanguage, t, type Lang } from './i18n'
import { useProgress } from './progress'
import { startAccount, useAccount } from './account'
import Avatar from './Avatar'
import Flame from './Flame'
import { Garland } from './Festive'
import Rostok from './Rostok'
import { dayKey, streak } from './schedule'
import Unlocked from './Unlocked'
import { beforeRoute, useRoute } from './router'
import { playSound, setSound, soundOn } from './sound'

startLook()
startAccount()

const NAV = [
  ['roadmap', t('Путь')],
  ['gambits', t('Дебюты')],
  ['middlegame', t('Миттельшпиль')],
  ['endgame', t('Эндшпиль')],
  ['puzzles', t('Задачи')],
  ['play', t('Играть')],
] as const

// Каждая страница загружается отдельно, когда её открывают.
type Page = { default: (props: { route: string[] }) => ReactNode }
const lessons = () => import('./pages/Routes')
const LOAD: Record<string, () => Promise<Page>> = {
  roadmap: () => import('./pages/Roadmap'),
  test: () => import('./pages/RatingTest'),
  review: () => import('./pages/Review'),
  settings: () => import('./pages/Settings'),
  me: () => import('./pages/Me'),
  privacy: () => import('./pages/Privacy'),
  classics: () => import('./pages/Classics'),
  own: () => import('./pages/OwnMistakes'),
  vision: () => import('./pages/Vision'),
  stats: () => import('./pages/Stats'),
  play: () => import('./pages/Play'),
  friend: () => import('./pages/Friend'),
  games: () => import('./pages/Games'),
  repertoire: () => import('./pages/RepertoirePage'),
  board: () => import('./pages/FreeBoard'),
  blitz: () => import('./pages/Blitz'),
  gambits: lessons, middlegame: lessons, endgame: lessons, puzzles: lessons, mistakes: lessons,
  home: () => import('./pages/Home'),
}
const PAGES = new Map([...new Set(Object.values(LOAD))].map((load) => [load, lazy(load)]))
const Search = lazy(() => import('./Search'))
const pageOf = ([section, id]: string[]) => (section === 'puzzles' && id === 'blitz' ? LOAD.blitz : Object.hasOwn(LOAD, section ?? '') ? LOAD[section] : LOAD.home)
beforeRoute((route) => pageOf(route)())

/** Очертания будущей страницы вместо пустоты. */
function Skeleton({ route: [section, id] }: { route: string[] }) {
  const board = section === 'board' || section === 'puzzles' || (['gambits', 'middlegame', 'endgame'].includes(section) && id)
  return (
    <main className={`${board ? 'screen' : 'page'} loading`} aria-busy="true" aria-label={t('Загрузка')}>
      {board ? <><i className="sk-board" /><i className="sk-title" /><i className="sk-task" /></> : <><i className="sk-title" /><i className="sk-line" /><div className="sk-cards">{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</div></>}
    </main>
  )
}

/** Страница не загрузилась: пропал интернет или вышла новая версия сайта. */
class Failure extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="page empty">
        <Rostok feeling="sad" />
        <h1>{t('Страница не открылась')}</h1>
        <p className="lead">{t('Проверьте интернет и попробуйте ещё раз. Прогресс сохранён.')}</p>
        <button className="btn btn-main btn-big" onClick={() => location.reload()}>{t('Обновить страницу')}</button>
      </main>
    )
  }
}

const TITLES: Record<string, string> = {
  test: t('Узнать свой рейтинг'), review: t('Повторение'), stats: t('Мои результаты'), games: t('Разбор своих партий'),
  me: t('Профиль'), privacy: t('Какие данные хранит сайт'), classics: t('Великие партии'),
  settings: t('Настройки'), own: t('Ошибки из своих партий'), vision: t('Зрение доски'),
  friend: t('Игра с другом'), repertoire: t('Мой репертуар'), board: t('Свободная доска'), mistakes: t('Ошибки'),
}

function SoundButton() {
  const [on, setOn] = useState(soundOn)
  const name = t(on ? 'Выключить звук' : 'Включить звук')
  function toggle() {
    setSound(!on)
    setOn(!on)
    playSound('move')
  }
  return <button className="tool" title={name} aria-label={name} onClick={toggle}><Icon name={on ? 'sound' : 'mute'} /></button>
}

export default function App() {
  const route = useRoute()
  const { rating, days } = useProgress()
  const { user } = useAccount()
  const row = streak(days, dayKey())
  const flame = t('Дней подряд: {n}', { n: row })
  const path = route.join('/')
  const [searching, setSearching] = useState(false)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // e.code: сочетание работает в любой раскладке.
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.code !== 'KeyK') return
      e.preventDefault()
      setSearching((on) => !on)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const Page = PAGES.get(pageOf(route))!

  useEffect(() => {
    const name = route[2] === 'map' ? t('Карта дебюта') : NAV.find(([key]) => key === route[0])?.[1] ?? TITLES[route[0]]
    document.title = name ? t('{name} — тренировка по шахматам', { name }) : t('Тренировка по шахматам: гамбиты, задачи, эндшпиль')
    window.scrollTo(0, 0)
  }, [path])

  return (
    <>
      <header className="top">
        <a className="brand" href="#/">
          <img src="./icons/logo.svg" alt="" width="36" height="36" />
          {t('Дерево ходов')}
        </a>
        <nav aria-label={t('Разделы')}>
          {NAV.map(([key, name]) => (
            <a key={key} href={`#/${key}`} aria-current={(route[0] === 'friend' ? 'play' : route[0]) === key ? 'page' : undefined} className={key === 'roadmap' ? 'only-wide' : undefined}><Icon name={key} />{name}</a>
          ))}
        </nav>
        <div className="top-tools">
          {row > 0 && <a className="top-flame" href="#/stats" title={flame} aria-label={flame}><Flame days={row} lit={Boolean(days[dayKey()])} />{row}</a>}
          <a className="top-rating" href="#/stats" title={t('Мои результаты')}>{t('Рейтинг')} <b>{rating}</b></a>
          <button className="tool" title={t('Поиск, Ctrl+K')} aria-label={t('Поиск')} aria-keyshortcuts="Control+K" onClick={() => setSearching(true)}><Icon name="search" /></button>
          <SoundButton />
          <a className="tool" href="#/me" title={t('Профиль')} aria-label={t('Профиль')} aria-current={route[0] === 'me' ? 'page' : undefined}>{user ? <Avatar user={user} /> : <Icon name="person" />}</a>
          <a className="tool" href="#/settings" title={t('Настройки')} aria-label={t('Настройки')}><Icon name="settings" /></a>
          <select className="only-large" aria-label={t('Язык')} value={lang} onChange={(e) => setLanguage(e.target.value as Lang)}>
            {Object.entries(LANGS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </div>
      </header>
      <Garland />
      <Unlocked />
      {searching && <Suspense fallback={null}><Search onClose={() => setSearching(false)} /></Suspense>}
      <Failure key={path}>
        <Suspense fallback={<Skeleton route={route} />}><Page route={route} /></Suspense>
      </Failure>
    </>
  )
}
