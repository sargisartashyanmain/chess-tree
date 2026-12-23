import { useMemo, useState } from 'react'
import GameReview from '../GameReview'
import { San } from '../San'
import { leaveTheory } from '../gameReview'
import { LoadError, fromPgn, loadGames, movesOf, type Imported, type Site } from '../games'
import { lang, t } from '../i18n'
import { getProgress, setAccount } from '../progress'
import { fromDay } from '../schedule'
import type { Side } from '../state'
import { nb } from '../text'
import { moveNumber } from '../tree'

/** Список не загружаем заново, когда возвращаются на страницу. */
let kept: Imported[] | null = null
const RESULT = { win: t('Победа'), draw: t('Ничья'), loss: t('Поражение') }

export default function Games() {
  const [account] = useState(() => getProgress().account)
  const [site, setSite] = useState<Site>(account?.site ?? 'lichess')
  const [name, setName] = useState(account?.name ?? '')
  const [games, setGames] = useState<Imported[] | null>(kept)
  const [state, setState] = useState<'idle' | 'loading' | string>('idle')
  const [open, setOpen] = useState<Imported | null>(null)
  const [pgn, setPgn] = useState('')
  const [side, setSide] = useState<Side>('w')
  const [bad, setBad] = useState(false)
  const moves = useMemo(() => (open ? movesOf(open.pgn) : null), [open])

  async function load() {
    const user = name.trim()
    if (!user) return
    setState('loading')
    try {
      const list = await loadGames(site, user)
      setAccount({ site, name: user })
      setGames((kept = list))
      setState('idle')
    } catch (e) {
      setState(e instanceof LoadError ? e.message : t('Партии не удалось прочитать.'))
    }
  }

  if (open && moves) return <GameReview moves={moves} side={open.side} title={`${open.white} — ${open.black}`} url={open.url} onBack={() => setOpen(null)} backName={t('К партиям')} />
  return (
    <main className="page">
      <h1>{t('Разбор своих партий')}</h1>
      <p className="lead">{nb(t('Введите ник, и сайт загрузит 20 последних партий. Пароль не нужен: партии открыты для всех.'))}</p>
      <form className="account" onSubmit={(e) => { e.preventDefault(); load() }}>
        <div className="choice" role="group" aria-label={t('Где вы играете')}>
          {([['lichess', 'Lichess'], ['chesscom', 'Chess.com']] as const).map(([key, title]) => <button key={key} type="button" className="btn" aria-pressed={site === key} onClick={() => setSite(key)}>{title}</button>)}
        </div>
        <input aria-label={t('Ник')} placeholder={t('Ник')} value={name} maxLength={40} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-main" disabled={state === 'loading' || !name.trim()}>{state === 'loading' ? t('Загружаем…') : t('Загрузить партии')}</button>
      </form>
      {state !== 'idle' && state !== 'loading' && <p className="down" role="alert">{nb(state)}</p>}
      {games && (games.length ? <ul className="games">{games.map((g) => <Row key={g.id} game={g} onOpen={() => setOpen(g)} />)}</ul> : <p className="lead">{nb(t('У этого игрока пока нет партий по обычным правилам.'))}</p>)}

      <h2>{t('Партия из файла или текста')}</h2>
      <form className="paste" onSubmit={(e) => {
        e.preventDefault()
        const game = fromPgn(pgn.trim(), side)
        setBad(!game)
        if (game) setOpen(game)
      }}>
        <textarea aria-label="PGN" rows={5} placeholder="1. e4 e5 2. Nf3 Nc6" value={pgn} onChange={(e) => setPgn(e.target.value)} />
        {bad && <p className="down" role="alert">{nb(t('Запись не читается. Нужна одна партия в формате PGN, ходы латинскими буквами.'))}</p>}
        <div className="hero-links">
          <div className="choice" role="group" aria-label={t('Ваш цвет')}>
            <button type="button" className="btn" aria-pressed={side === 'w'} onClick={() => setSide('w')}>{t('Белые')}</button>
            <button type="button" className="btn" aria-pressed={side === 'b'} onClick={() => setSide('b')}>{t('Чёрные')}</button>
          </div>
          <label className="btn">{t('Открыть файл')}<input className="sr-only" type="file" accept=".pgn,.txt" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f && f.size < 1e6) setPgn(await f.text()) }} /></label>
          <button className="btn btn-main" disabled={!pgn.trim()}>{t('Разобрать партию')}</button>
        </div>
      </form>
    </main>
  )
}

function Row({ game: g, onOpen }: { game: Imported; onOpen: () => void }) {
  const [moves, left] = useMemo(() => {
    const m = movesOf(g.pgn)
    return [m, m && leaveTheory(m, g.side)] as const
  }, [g])
  if (!moves) return null
  const off = left && left.expected.length ? moves[left.ply] : null
  return (
    <li>
      <button onClick={onOpen}>
        <b>{g.side === 'w' ? g.black : g.white}</b>
        <span className={g.result === 'win' ? 'up' : g.result === 'loss' ? 'down' : undefined}>{RESULT[g.result]}</span>
        <span>{g.side === 'w' ? t('за белых') : t('за чёрных')}, {fromDay(g.date).toLocaleDateString(lang, { day: 'numeric', month: 'long' })}</span>
        <span className="games-theory">
          {!left ? t('Дебюта нет в уроках') : off ? (
            <>{nb(left.lesson.name)}. {off.color === g.side ? t('Вы ушли из теории:') : t('Соперник ушёл из теории:')} {moveNumber(off)} <San move={off} /></>
          ) : <>{nb(left.lesson.name)}. {t('Весь вариант по теории')}</>}
        </span>
      </button>
    </li>
  )
}
