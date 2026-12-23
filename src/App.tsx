import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { startLook } from './look'
import { LANGS, lang, setLanguage, t, type Lang } from './i18n'
import { useProgress } from './progress'
import Unlocked from './Unlocked'
import { useRoute } from './router'
import { playSound, setSound, soundOn } from './sound'

startLook()

const NAV = [
  ['roadmap', t('Путь')],
  ['gambits', t('Дебюты')],
  ['middlegame', t('Миттельшпиль')],
  ['endgame', t('Эндшпиль')],
  ['puzzles', t('Задачи')],
  ['play', t('Играть')],
] as const

// Каждая страница загружается отдельно, когда её открывают.
const Lessons = lazy(() => import('./pages/Routes'))
const PAGES: Record<string, ReturnType<typeof lazy<(props: { route: string[] }) => ReactNode>>> = {
  roadmap: lazy(() => import('./pages/Roadmap')),
  test: lazy(() => import('./pages/RatingTest')),
  review: lazy(() => import('./pages/Review')),
  settings: lazy(() => import('./pages/Settings')),
  own: lazy(() => import('./pages/OwnMistakes')),
  vision: lazy(() => import('./pages/Vision')),
  stats: lazy(() => import('./pages/Stats')),
  play: lazy(() => import('./pages/Play')),
  friend: lazy(() => import('./pages/Friend')),
  games: lazy(() => import('./pages/Games')),
  repertoire: lazy(() => import('./pages/RepertoirePage')),
  board: lazy(() => import('./pages/FreeBoard')),
  blitz: lazy(() => import('./pages/Blitz')),
  gambits: Lessons, middlegame: Lessons, endgame: Lessons, puzzles: Lessons, mistakes: Lessons,
  home: lazy(() => import('./pages/Home')),
}
const Search = lazy(() => import('./Search'))
const pageOf = ([section, id]: string[]) => (section === 'puzzles' && id === 'blitz' ? PAGES.blitz : Object.hasOwn(PAGES, section ?? '') ? PAGES[section] : PAGES.home)

/** Страница не загрузилась: пропал интернет или вышла новая версия сайта. */
class Failure extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="page empty">
        <h1>{t('Страница не открылась')}</h1>
        <p className="lead">{t('Проверьте интернет и попробуйте ещё раз. Прогресс сохранён.')}</p>
        <button className="btn btn-main btn-big" onClick={() => location.reload()}>{t('Обновить страницу')}</button>
      </main>
    )
  }
}

const TITLES: Record<string, string> = {
  test: t('Узнать свой рейтинг'), review: t('Повторение'), stats: t('Мои результаты'), games: t('Разбор своих партий'),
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
  const { rating } = useProgress()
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
  const Page = pageOf(route)

  useEffect(() => {
    const name = route[2] === 'map' ? t('Карта дебюта') : NAV.find(([key]) => key === route[0])?.[1] ?? TITLES[route[0]]
    document.title = name ? t('{name} — тренировка по шахматам', { name }) : t('Тренировка по шахматам: гамбиты, задачи, эндшпиль')
    window.scrollTo(0, 0)
  }, [path])

  return (
    <>
      <header className="top">
        <a className="brand" href="#/">
          <Icon name="gambits" />
          {t('Дерево ходов')}
        </a>
        <nav aria-label={t('Разделы')}>
          {NAV.map(([key, name]) => (
            <a key={key} href={`#/${key}`} aria-current={(route[0] === 'friend' ? 'play' : route[0]) === key ? 'page' : undefined} className={key === 'roadmap' ? 'only-wide' : undefined}><Icon name={key} />{name}</a>
          ))}
        </nav>
        <div className="top-tools">
          <a className="top-rating" href="#/stats" title={t('Мои результаты')}>{t('Рейтинг')} <b>{rating}</b></a>
          <button className="tool" title={t('Поиск, Ctrl+K')} aria-label={t('Поиск')} aria-keyshortcuts="Control+K" onClick={() => setSearching(true)}><Icon name="search" /></button>
          <SoundButton />
          <a className="tool" href="#/settings" title={t('Настройки')} aria-label={t('Настройки')}><Icon name="settings" /></a>
          <select className="only-large" aria-label={t('Язык')} value={lang} onChange={(e) => setLanguage(e.target.value as Lang)}>
            {Object.entries(LANGS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </div>
      </header>
      <Unlocked />
      {searching && <Suspense fallback={null}><Search onClose={() => setSearching(false)} /></Suspense>}
      <Failure key={path}>
        <Suspense fallback={<main className="page loading" aria-busy="true" aria-label={t('Загрузка')} />}><Page route={route} /></Suspense>
      </Failure>
    </>
  )
}
