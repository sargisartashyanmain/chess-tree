import { useState } from 'react'
import { ENDGAMES } from '../data/endgames'
import { t } from '../i18n'
import { LESSONS } from '../lessons'
import { getProgress } from '../progress'
import { PUZZLES, byTheme, puzzleById } from '../puzzles'
import { weakPool } from '../themeStats'
import EndgameTrainer from './EndgameTrainer'
import LessonPage from './LessonPage'
import MapPage from './MapPage'
import PuzzleTrainer from './PuzzleTrainer'
import { EndgameList, GambitList, MiddlegameList } from './lists'

/** Уроки, задачи и окончания: им нужно всё содержание сайта. */
export default function Lessons({ route: [section, id, sub] }: { route: string[] }) {
  if (section === 'puzzles' && id === 'weak') return <WeakThemes />
  if (section === 'puzzles') return <PuzzleTrainer title={t('Задачи')} pool={PUZZLES} back="#/" first={id ? puzzleById(id) : undefined} />
  if (section === 'mistakes') return <PuzzleTrainer title={t('Ошибки')} pool={PUZZLES} back="#/" mistakes />
  const lesson = LESSONS[id]
  if (lesson?.section !== section) return section === 'gambits' ? <GambitList /> : section === 'middlegame' ? <MiddlegameList /> : <EndgameList />
  if (sub === 'map' && section === 'gambits') return <MapPage lesson={lesson} />
  if (sub !== 'practice') return <LessonPage lesson={lesson} chapterId={sub} />
  if (lesson.tasks)
    return <PuzzleTrainer title={t('{name}: задачи', { name: lesson.name })} pool={byTheme(lesson.tasks)} back={`#/${section}`} lesson={`#/${section}/${id}`} />
  const i = ENDGAMES.findIndex((e) => e.id === id)
  return <EndgameTrainer endgame={ENDGAMES[i]} next={ENDGAMES[i + 1]} />
}

/** Темы выбираем один раз: пока решают, набор не меняется. */
function WeakThemes() {
  const [pool] = useState(() => weakPool(getProgress()))
  return <PuzzleTrainer title={t('Слабые темы')} pool={pool} back="#/stats" empty={t('Слабых тем пока не видно. Решите ещё несколько задач на разные темы.')} />
}
