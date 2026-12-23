import { useEffect, useState } from 'react'
import { ENDGAMES } from './data/endgames'
import { Icon } from './Icon'
import { LANGS, lang, setLanguage, t, type Lang } from './i18n'
import { LESSONS } from './lessons'
import Blitz from './pages/Blitz'
import EndgameTrainer from './pages/EndgameTrainer'
import Friend from './pages/Friend'
import FreeBoard from './pages/FreeBoard'
import Games from './pages/Games'
import Home from './pages/Home'
import LessonPage from './pages/LessonPage'
import MapPage from './pages/MapPage'
import Play from './pages/Play'
import PuzzleTrainer from './pages/PuzzleTrainer'
import RatingTest from './pages/RatingTest'
import RepertoirePage from './pages/RepertoirePage'
import ReviewPage from './pages/Review'
import Roadmap from './pages/Roadmap'
import Stats from './pages/Stats'
import { EndgameList, GambitList, MiddlegameList } from './pages/lists'
import { getProgress, useProgress } from './progress'
import { PUZZLES, byTheme, puzzleById } from './puzzles'
import { useRoute } from './router'
import { playSound, setSound, soundOn } from './sound'
import { weakPool } from './themeStats'

const NAV = [
  ['roadmap', t('Путь')],
  ['gambits', t('Дебюты')],
  ['middlegame', t('Миттельшпиль')],
  ['endgame', t('Эндшпиль')],
  ['puzzles', t('Задачи')],
  ['play', t('Играть')],
] as const

function Page({ route: [section, id, sub] }: { route: string[] }) {
  if (section === 'puzzles' && id === 'blitz') return <Blitz />
  if (section === 'puzzles' && id === 'weak') return <WeakThemes />
  if (section === 'puzzles') return <PuzzleTrainer title={t('Задачи')} pool={PUZZLES} back="#/" first={id ? puzzleById(id) : undefined} />
  if (section === 'mistakes') return <PuzzleTrainer title={t('Ошибки')} pool={PUZZLES} back="#/" mistakes />
  if (section === 'roadmap') return <Roadmap />
  if (section === 'test') return <RatingTest />
  if (section === 'review') return <ReviewPage lessonId={id} chapterId={sub} />
  if (section === 'stats') return <Stats />
  if (section === 'play') return <Play opening={id} />
  if (section === 'friend') return <Friend code={id} />
  if (section === 'games') return <Games />
  if (section === 'repertoire') return <RepertoirePage side={id === 'b' ? 'b' : 'w'} />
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

/** Темы выбираем один раз: пока решают, набор не меняется. */
function WeakThemes() {
  const [pool] = useState(() => weakPool(getProgress()))
  return <PuzzleTrainer title={t('Слабые темы')} pool={pool} back="#/stats" empty={t('Слабых тем пока не видно. Решите ещё несколько задач на разные темы.')} />
}

const TITLES: Record<string, string> = {
  test: t('Узнать свой рейтинг'), review: t('Повторение'), stats: t('Мои результаты'), games: t('Разбор своих партий'),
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
  return <button className="sound" title={name} aria-label={name} onClick={toggle}><Icon name={on ? 'sound' : 'mute'} /></button>
}

export default function App() {
  const route = useRoute()
  const { rating } = useProgress()
  const path = route.join('/')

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
          <SoundButton />
          <select aria-label={t('Язык')} value={lang} onChange={(e) => setLanguage(e.target.value as Lang)}>
            {Object.entries(LANGS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </div>
      </header>
      <Page key={path} route={route} />
    </>
  )
}
