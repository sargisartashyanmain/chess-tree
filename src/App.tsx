import { useEffect } from 'react'
import { ENDGAMES } from './data/endgames'
import { Icon } from './Icon'
import { LANGS, lang, setLanguage, t, type Lang } from './i18n'
import { LESSONS } from './lessons'
import EndgameTrainer from './pages/EndgameTrainer'
import FreeBoard from './pages/FreeBoard'
import Home from './pages/Home'
import LessonPage from './pages/LessonPage'
import MapPage from './pages/MapPage'
import PuzzleTrainer from './pages/PuzzleTrainer'
import RatingTest from './pages/RatingTest'
import Roadmap from './pages/Roadmap'
import { EndgameList, GambitList, MiddlegameList } from './pages/lists'
import { useProgress } from './progress'
import { PUZZLES, byTheme } from './puzzles'
import { useRoute } from './router'

const NAV = [
  ['roadmap', t('Путь')],
  ['gambits', t('Гамбиты')],
  ['middlegame', t('Миттельшпиль')],
  ['endgame', t('Эндшпиль')],
  ['puzzles', t('Задачи')],
  ['board', t('Доска')],
] as const

function Page({ route: [section, id, sub] }: { route: string[] }) {
  if (section === 'puzzles') return <PuzzleTrainer title={t('Задачи')} pool={PUZZLES} back="#/" />
  if (section === 'mistakes') return <PuzzleTrainer title={t('Ошибки')} pool={PUZZLES} back="#/" mistakes />
  if (section === 'roadmap') return <Roadmap />
  if (section === 'test') return <RatingTest />
  if (section === 'board') return <FreeBoard />
  if (section === 'gambits' || section === 'middlegame' || section === 'endgame') {
    const lesson = LESSONS[id]
    if (lesson?.section !== section) return section === 'gambits' ? <GambitList /> : section === 'middlegame' ? <MiddlegameList /> : <EndgameList />
    if (sub === 'map' && section === 'gambits') return <MapPage lesson={lesson} />
    if (sub !== 'practice') return <LessonPage lesson={lesson} chapterId={sub} />
    if (lesson.tasks)
      return <PuzzleTrainer title={t('{name}: задачи', { name: lesson.name })} pool={byTheme(lesson.tasks)} back={`#/${section}`} lesson={`#/${section}/${id}`} />
    const i = ENDGAMES.findIndex((e) => e.id === id)
    return <EndgameTrainer endgame={ENDGAMES[i]} next={ENDGAMES[i + 1]} />
  }
  return <Home />
}

export default function App() {
  const route = useRoute()
  const { rating } = useProgress()
  const path = route.join('/')

  useEffect(() => {
    const name = route[0] === 'test' ? t('Узнать свой рейтинг') : route[2] === 'map' ? t('Карта дебюта') : NAV.find(([key]) => key === route[0])?.[1]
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
            <a key={key} href={`#/${key}`} aria-current={route[0] === key ? 'page' : undefined} className={key === 'board' ? 'only-wide' : undefined}><Icon name={key} />{name}</a>
          ))}
        </nav>
        <div className="top-tools">
          <a className="top-rating" href="#/test" title={t('Узнать свой рейтинг')}>{t('Рейтинг')} <b>{rating}</b></a>
          <select aria-label={t('Язык')} value={lang} onChange={(e) => setLanguage(e.target.value as Lang)}>
            {Object.entries(LANGS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </div>
      </header>
      <Page key={path} route={route} />
    </>
  )
}
