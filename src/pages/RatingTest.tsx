import { useEffect, useMemo, useState } from 'react'
import type { Move } from 'chess.js'
import Workspace from '../Workspace'
import { STAGES, stageFor } from '../data/roadmap'
import { newGame, playTrail } from '../game'
import Rostok, { Verdict } from '../Rostok'
import { t } from '../i18n'
import { recordTest, useProgress } from '../progress'
import { PUZZLES, puzzleMoves, type Puzzle } from '../puzzles'
import { TEST_LENGTH, estimate, nextTestPuzzle, weakest, type Answer, type Phase } from '../rating'
import { href } from '../router'
import { nb } from '../text'
import { useSound } from '../sound'

const SECTION: Record<Phase, 'gambits' | 'middlegame' | 'endgame'> = { opening: 'gambits', middlegame: 'middlegame', endgame: 'endgame' }

export default function RatingTest() {
  const { test } = useProgress()
  const [answers, setAnswers] = useState<Answer[] | null>(null)
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)

  function start() {
    setAnswers([])
    setPuzzle(nextTestPuzzle(PUZZLES, []))
  }
  function answer(ok: boolean) {
    const all = [...answers!, { puzzle: puzzle!, ok }]
    setAnswers(all)
    if (all.length < TEST_LENGTH) return setPuzzle(nextTestPuzzle(PUZZLES, all))
    const result = estimate(all)
    recordTest({ ...result, solved: all.filter((a) => a.ok).length, weak: weakest(all) }, all.map((a) => [a.puzzle.id, a.ok]))
    setPuzzle(null)
  }

  if (answers && puzzle) return <Question key={puzzle.id} puzzle={puzzle} answers={answers} onAnswer={answer} />

  if (test) {
    const stage = stageFor(test.rating)
    const names: Record<Phase, string> = { opening: t('Дебют'), middlegame: t('Миттельшпиль'), endgame: t('Эндшпиль') }
    return (
      <main className="page test-result">
        <Rostok feeling="happy" />
        <h1>{t('Ваш рейтинг: {rating}', { rating: test.rating })}</h1>
        <p className="lead">{nb(t('Скорее всего, он лежит между {from} и {to}. Решено {solved} из {total}.', { from: test.rating - test.error, to: test.rating + test.error, solved: test.solved, total: TEST_LENGTH }))}</p>
        <dl className="result-list">
          <div>
            <dt>{t('Ваш этап')}</dt>
            <dd><b>{t(stage.name)}</b><p>{nb(t(stage.text))}</p><a className="btn btn-main" href="#/roadmap">{t('Открыть путь')}</a></dd>
          </div>
          {test.weak && <div>
            <dt>{t('Что подтянуть')}</dt>
            <dd><b>{names[test.weak]}</b><p>{nb(t('На этой стадии партии ответы были слабее остальных. По нескольким задачам это только подсказка.'))}</p><a className="btn" href={href(SECTION[test.weak])}>{t('Перейти в раздел')}</a></dd>
          </div>}
          <div>
            <dt>{t('Задачи')}</dt>
            <dd><b>{t('Подобраны под вас')}</b><p>{nb(t('Сложность начинается с этого рейтинга и меняется после каждой задачи.'))}</p><a className="btn" href="#/puzzles">{t('Решать задачи')}</a></dd>
          </div>
        </dl>
        <p className="meta">
          <span>{nb(t('Это рейтинг по задачам на шкале Lichess. Рейтинг в партиях обычно от него отличается.'))}</span>
          <button className="link" onClick={start}>{t('Пройти ещё раз')}</button>
        </p>
      </main>
    )
  }

  return (
    <main className="page test-start">
      <Rostok />
      <h1>{t('Узнайте свой рейтинг')}</h1>
      <p className="lead">{nb(t('{n} задач, которые подстраиваются под вас: решили — следующая сложнее, ошиблись — легче. В конце сайт покажет рейтинг, ваш этап и что тренировать.', { n: TEST_LENGTH }))}</p>
      <ul className="rules">
        <li>{nb(t('На каждую задачу одна попытка, подсказок нет.'))}</li>
        <li>{nb(t('Если хода не видно, нажмите «Не знаю»: угаданный ход завысит оценку.'))}</li>
        <li>{nb(t('Времени сколько угодно.'))}</li>
      </ul>
      <button className="btn btn-main btn-big" onClick={start}>{t('Начать тест')}</button>
      <p className="meta stages-line">{STAGES.map((s) => <span key={s.id}><b>{t(s.name)}</b> {s.range}</span>)}</p>
    </main>
  )
}

function Question({ puzzle, answers, onAnswer }: { puzzle: Puzzle; answers: Answer[]; onAnswer: (ok: boolean) => void }) {
  const moves = useMemo(() => puzzleMoves(puzzle), [puzzle])
  const [game, setGame] = useState(() => newGame(puzzle.before))
  const [result, setResult] = useState<boolean | null>(null)
  const step = game.nodes[game.current].trail.length
  const yours = step % 2 === 1 && result === null
  const side = moves[1].color

  useEffect(() => {
    if (yours || result !== null) return
    const timer = setTimeout(() => setGame((g) => playTrail(g, moves.slice(0, step + 1))), 500)
    return () => clearTimeout(timer)
  }, [step, yours, result, moves])

  useEffect(() => {
    if (result === null) return
    const timer = setTimeout(() => onAnswer(result), 1100)
    return () => clearTimeout(timer)
  }, [result])

  useSound(result === null ? null : result ? 'right' : 'wrong')

  function onMove(move: Move) {
    const mate = move.san.endsWith('#')
    const right = move.lan === moves[step].lan || mate
    setGame((g) => playTrail(g, [...g.nodes[g.current].trail, move]))
    if (!right) setResult(false)
    else if (mate || step + 1 >= moves.length) setResult(true)
  }

  return (
    <Workspace
      heat={false}
      game={game}
      title={t('Задача {n} из {total}', { n: answers.length + 1, total: TEST_LENGTH })}
      back={{ href: '#/', name: t('Прервать') }}
      side={side}
      active={yours}
      fan={false}
      onMove={onMove}
      controls={<button className="btn" disabled={!yours} onClick={() => setResult(false)}>{t('Не знаю')}</button>}
    >
      <Verdict tone={result === null ? null : result ? 'good' : 'bad'}>
        <strong>{result === null ? (side === 'w' ? t('Ход белых') : t('Ход чёрных')) : result ? t('Верно') : t('Мимо')}</strong>
        <p>{result === null ? t('Найдите лучший ход.') : t('Подбираем следующую задачу.')}</p>
      </Verdict>
      <ol className="dots" aria-label={t('Ответы')}>
        {Array.from({ length: TEST_LENGTH }, (_, i) => <li key={i} className={i < answers.length ? (answers[i].ok ? 'is-good' : 'is-bad') : i === answers.length ? 'is-now' : ''} />)}
      </ol>
    </Workspace>
  )
}
