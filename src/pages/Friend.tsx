import { lazy, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import GameOver from '../GameOver'
import Workspace from '../Workspace'
import { ending } from '../ending'
import { newGame, playTrail } from '../game'
import Rostok from '../Rostok'
import { t } from '../i18n'
import { newMatch, other, replay, scoreOf, ticking, turnOf, type Match, type Time } from '../match'
import { PHRASES, Session, forgetHost, guestSeat, hostSeat, isCode, linkTo, savedHost, type Phrase, type Seat, type Status } from '../online'
import { playSound, useSound } from '../sound'
import type { Outcome, Side } from '../state'
import { nb } from '../text'

/** По ссылке приходят впервые, поэтому тяжёлый разбор грузим, только когда он понадобится. */
const GameReview = lazy(() => import('../GameReview'))

const SAY = [t('Привет!'), t('Удачи!'), t('Хороший ход!'), t('Ой!'), t('Дайте подумать'), t('Спасибо за игру!'), t('Ещё партию?'), t('Мне пора, пока!')].slice(0, PHRASES)

const TIMES: [string, Time | null][] = [
  ['', null],
  ['3 + 2', { base: 180_000, inc: 2000 }],
  ['5 + 3', { base: 300_000, inc: 3000 }],
  ['10 + 0', { base: 600_000, inc: 0 }],
  ['15 + 10', { base: 900_000, inc: 10_000 }],
]

/** Игра с другом по ссылке. Без кода — хозяин, с кодом — гость. */
export default function Friend({ route: [, code] }: { route: string[] }) {
  const [seat, setSeat] = useState<Seat | null>(() => {
    if (!code) return savedHost()
    // Уже играли по этой ссылке: возвращаемся сразу.
    const guest = isCode(code) ? guestSeat(code) : null
    return guest?.known ? guest : null
  })
  const leave = () => {
    if (code) location.hash = '#/friend'
    else setSeat(null)
  }

  if (seat) return <Room key={seat.code} seat={seat} onLeave={leave} />
  if (!code) return <Invite onCreate={setSeat} />
  return (
    <main className="page empty">
      <h1>{isCode(code) ? t('Вас зовут сыграть') : t('Ссылка не подходит')}</h1>
      <p className="lead">{nb(isCode(code) ? t('Партия начнётся, как только браузеры соединятся.') : t('Скорее всего, она скопирована не целиком. Попросите прислать её ещё раз.'))}</p>
      <div className="hero-links">
        {isCode(code) && <button className="btn btn-main btn-big" autoFocus onClick={() => setSeat(guestSeat(code))}>{t('Присоединиться')}</button>}
        <a className="btn btn-big" href="#/friend">{t('Создать свою партию')}</a>
      </div>
      {isCode(code) && <Privacy />}
    </main>
  )
}

const Privacy = () => <p className="muted fine">{nb(t('Ходы идут напрямую между браузерами, поэтому соперник может узнать ваш IP-адрес. Играйте с теми, кого знаете.'))}</p>

function Invite({ onCreate }: { onCreate: (seat: Seat) => void }) {
  const [side, setSide] = useState<Side | 'random'>('random')
  const [time, setTime] = useState(3)
  const [from, setFrom] = useState('')
  // Дебюты грузим отдельно: другу, который пришёл по ссылке, они не нужны.
  const [lessons, setLessons] = useState<typeof import('../lessons') | null>(null)
  useEffect(() => {
    import('../lessons').then(setLessons, () => {})
  }, [])
  return (
    <main className="page play">
      <h1>{t('Игра с другом')}</h1>
      <p className="lead">{nb(t('Создайте партию и отправьте другу ссылку. Регистрация не нужна.'))}</p>
      <form
        className="setup"
        onSubmit={(e) => {
          e.preventDefault()
          onCreate(hostSeat(newMatch(side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side, TIMES[time][1], 1, from && lessons ? lessons.openingMoves(from).map((m) => m.lan) : [])))
        }}
      >
        <fieldset>
          <legend>{t('Ваш цвет')}</legend>
          <div className="choice">
            {([['w', t('Белые')], ['b', t('Чёрные')], ['random', t('Случайно')]] as const).map(([key, name]) => (
              <button key={key} type="button" className="btn" aria-pressed={side === key} onClick={() => setSide(key)}>{name}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t('Время: минуты на партию + секунды за ход')}</legend>
          <div className="choice">
            {TIMES.map(([name], i) => (
              <button key={i} type="button" className="btn" aria-pressed={time === i} onClick={() => setTime(i)}>{name || t('Без часов')}</button>
            ))}
          </div>
        </fieldset>
        <label>
          <span>{t('Начать с позиции')}</span>
          <select value={from} disabled={!lessons} onChange={(e) => setFrom(e.target.value)}>
            <option value="">{t('Начальная расстановка')}</option>
            {lessons && Object.values(lessons.LESSONS).filter((l) => l.section === 'gambits').map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <button className="btn btn-main btn-big">{t('Создать ссылку')}</button>
      </form>
      <Privacy />
    </main>
  )
}

function Room({ seat, onLeave }: { seat: Seat; onLeave: () => void }) {
  const [session, setSession] = useState<Session | null>(null)
  useEffect(() => {
    const s = new Session(seat)
    setSession(s)
    return () => s.close(false)
  }, [seat])
  if (!session) return null
  const quit = () => {
    session.close(true)
    if (seat.role === 'host') forgetHost()
    onLeave()
  }
  return <Table session={session} host={seat.role === 'host'} onQuit={quit} />
}

function Table({ session, host, onQuit }: { session: Session; host: boolean; onQuit: () => void }) {
  const { status, match } = useSyncExternalStore(session.subscribe, session.get)
  const [met, setMet] = useState(false)
  useEffect(() => {
    if (status === 'playing') setMet(true)
  }, [status])

  // Хозяин после обновления страницы сразу видит доску: гость вернётся сам.
  if (match && (met || status === 'lost' || match.moves.length > match.start)) return <Online key={match.round} session={session} match={match} onQuit={onQuit} />
  return host ? <Waiting code={session.code} status={status} onQuit={onQuit} /> : <Joining status={status} onQuit={onQuit} />
}

const PROBLEMS: Partial<Record<Status, string>> = {
  offline: t('Сервис, который соединяет игроков, не отвечает. Проверьте интернет: сайт пробует снова.'),
  unsupported: t('Этот браузер не умеет соединяться напрямую. Откройте ссылку в другом.'),
}

function Waiting({ code, status, onQuit }: { code: string; status: Status; onQuit: () => void }) {
  const link = linkTo(code)
  const [copied, setCopied] = useState(false)
  const [qr, setQr] = useState('')
  useEffect(() => {
    import('uqr').then(({ renderSVG }) => setQr(renderSVG(link, { border: 2, ecc: 'M' })), () => {})
  }, [link])
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      document.querySelector<HTMLInputElement>('.invite input')?.select()
    }
  }
  return (
    <main className="page empty">
      <Rostok feeling="think" />
      <h1>{t('Отправьте ссылку другу')}</h1>
      <p className="lead" aria-live="polite">{nb(PROBLEMS[status] ?? (status === 'waiting' ? t('Ждём соперника. Не закрывайте эту страницу: партия начнётся, когда он откроет ссылку.') : t('Готовим партию…')))}</p>
      <div className="invite">
        <input readOnly aria-label={t('Ссылка на партию')} value={link} onFocus={(e) => e.target.select()} />
        <button className="btn btn-main" onClick={copy}>{copied ? t('Скопировано') : t('Скопировать')}</button>
        {'share' in navigator && <button className="btn" onClick={() => navigator.share({ title: t('Партия в шахматы'), url: link }).catch(() => {})}>{t('Поделиться')}</button>}
      </div>
      {qr && (
        <figure className="qr">
          <img src={`data:image/svg+xml,${encodeURIComponent(qr)}`} alt={t('QR-код со ссылкой на партию')} width="200" height="200" />
          <figcaption>{nb(t('Друг рядом? Пусть наведёт камеру телефона.'))}</figcaption>
        </figure>
      )}
      <button className="link" onClick={onQuit}>{t('Отменить')}</button>
    </main>
  )
}

function Joining({ status, onQuit }: { status: Status; onQuit: () => void }) {
  const [head, note] =
    status === 'busy' ? [t('Место занято'), t('В этой партии уже играют двое.')]
    : status === 'left' ? [t('Соперник вышел'), t('Партия закрыта. Создайте свою и отправьте ему ссылку.')]
    : status === 'absent' ? [t('Соперника пока нет'), t('Он закрыл страницу или отменил партию. Если вернётся, игра начнётся сама.')]
    : status === 'blocked' ? [t('Не получается соединиться'), t('Одна из сетей не пропускает прямое соединение. Попробуйте другой интернет, например мобильный вместо Wi-Fi.')]
    : [t('Соединяемся…'), PROBLEMS[status] ?? t('Обычно это занимает несколько секунд.')]
  return (
    <main className="page empty">
      <h1>{head}</h1>
      <p className="lead" aria-live="polite">{nb(note)}</p>
      <button className="btn btn-big" onClick={onQuit}>{t('Создать свою партию')}</button>
    </main>
  )
}

function finale(match: Match, side: Side): { result: Outcome; text: string } | null {
  if (!match.result) return null
  const { winner, reason } = match.result
  const result: Outcome = winner === null ? 'draw' : winner === side ? 'win' : 'loss'
  if (reason === 'board') return ending(replay(match.moves)!, side) ?? { result, text: '' }
  if (reason === 'resign') return { result, text: result === 'win' ? t('Соперник сдался.') : t('Вы сдались.') }
  if (reason === 'agreed') return { result, text: t('Вы договорились о ничьей.') }
  return { result, text: result === 'win' ? t('У соперника вышло время.') : result === 'loss' ? t('У вас вышло время.') : t('Время вышло, но мат поставить нечем.') }
}

function Online({ session, match, onQuit }: { session: Session; match: Match; onQuit: () => void }) {
  const { status, draw, again, said } = useSyncExternalStore(session.subscribe, session.get)
  const [review, setReview] = useState(false)
  const [seen, setSeen] = useState(false)
  const openReview = () => {
    setSeen(true)
    setReview(true)
  }
  const side = session.side!
  const path = match.moves.join('/')
  const game = useMemo(() => playTrail(newGame(), replay(match.moves)!.history({ verbose: true })), [path])
  const { trail } = game.nodes[game.current]
  const end = finale(match, side)
  const joined = status === 'playing'
  const score = scoreOf(match)
  const mine = match.hostSide === side ? 'host' : 'guest'
  const yours = !end && turnOf(match) === side
  useSound(end?.result ?? null)

  // Вкладка в фоне: показываем в её названии, что пора ходить.
  useEffect(() => {
    const name = document.title
    const show = () => {
      document.title = document.hidden && yours && joined ? `● ${t('Ваш ход')}` : name
    }
    show()
    document.addEventListener('visibilitychange', show)
    return () => {
      document.removeEventListener('visibilitychange', show)
      document.title = name
    }
  }, [yours, joined])

  if (review) return <GameReview moves={trail} side={side} title={t('Разбор партии')} onBack={() => setReview(false)} backName={t('К партии')} />

  const rematch = joined && <button className={`btn${again === 'theirs' ? ' btn-main' : ''}`} disabled={again === 'mine'} onClick={() => session.playAgain()}>{again === 'mine' ? t('Ждём ответа') : t('Реванш')}</button>
  const tally = <p className="score">{t('Счёт')} <b>{points(score[mine])} : {points(score[mine === 'host' ? 'guest' : 'host'])}</b> <span>{t('вы и соперник')}</span></p>
  const [head, note] = end
    ? [end.result === 'win' ? t('Вы победили') : end.result === 'draw' ? t('Ничья') : t('Победил соперник'), end.text]
    : status === 'left'
      ? [t('Соперник вышел'), t('Партия осталась незаконченной.')]
      : !joined
        ? [t('Соединение прервалось'), t('Часы стоят. Партия продолжится, как только связь вернётся.')]
        : [yours ? t('Ваш ход') : t('Ход соперника'), side === 'w' ? t('Вы играете белыми.') : t('Вы играете чёрными.')]

  return (
    <Workspace
      heat={false}
      game={game}
      title={t('Игра с другом')}
      back={{ name: t('Выйти'), onClick: () => (end || status === 'left' || window.confirm(t('Выйти и закончить партию?'))) && onQuit() }}
      side={side}
      active={yours && joined}
      fan={false}
      onMove={(m) => session.move(m.lan)}
      controls={
        end || status === 'left' ? (
          <>
            {rematch}
            <button className={`btn${again === 'theirs' ? '' : ' btn-main'}`} disabled={!trail.length} onClick={openReview}>{t('Разобрать партию')}</button>
          </>
        ) : (
          <>
            <button className={`btn${draw === 'theirs' ? ' btn-main' : ''}`} disabled={!joined || draw === 'mine' || trail.length < match.start + 2} onClick={() => session.offerDraw()}>{draw === 'mine' ? t('Ничья предложена') : draw === 'theirs' ? t('Принять ничью') : t('Предложить ничью')}</button>
            <button className="btn" disabled={!joined} onClick={() => window.confirm(t('Сдаться и закончить партию?')) && session.resign()}>{t('Сдаться')}</button>
          </>
        )
      }
    >
      {end && !seen && (
        <GameOver result={end.result} text={end.text} moves={trail.length} onReview={trail.length ? openReview : null}>
          {again === 'theirs' && <p role="alert"><b>{t('Соперник хочет реванш.')}</b></p>}
          {rematch}
          <button className="btn" onClick={() => setSeen(true)}>{t('К доске')}</button>
        </GameOver>
      )}
      {draw === 'theirs' && !end && (
        <div className="offer" role="alert">
          <b>{t('Соперник предлагает ничью')}</b>
          <span><button className="btn btn-main" onClick={() => session.offerDraw()}>{t('Согласиться')}</button><button className="btn" onClick={() => session.declineDraw()}>{t('Играть дальше')}</button></span>
        </div>
      )}
      {match.time && (
        <div className="duel">
          <Clock session={session} match={match} side={other(side)} name={t('Соперник')} />
          <Clock session={session} match={match} side={side} name={t('Вы')} />
        </div>
      )}
      <div className={`verdict${end?.result === 'win' ? ' is-good' : end?.result === 'loss' || (!joined && !end) ? ' is-bad' : ''}`} aria-live="polite">
        <strong>{head}</strong>
        <p>{nb(note)}</p>
      </div>
      {(match.round > 1 || end) && tally}
      {joined && <Talk session={session} said={said} />}
      {again === 'theirs' && <p role="alert"><b>{t('Соперник хочет реванш.')}</b></p>}
      {end && status === 'left' && <p className="muted">{t('Соперник вышел')}.</p>}
    </Workspace>
  )
}

/** 1, ½, 1½. */
const points = (n: number) => (n % 1 ? `${Math.floor(n) || ''}½` : String(n))

/** Готовые фразы вместо чата: нечего модерировать и не нужно печатать. */
function Talk({ session, said }: { session: Session; said: Phrase | null }) {
  const [fresh, setFresh] = useState(false)
  useEffect(() => {
    if (!said) return
    setFresh(true)
    if (!said.mine) playSound('tick')
    const timer = setTimeout(() => setFresh(false), 6000)
    return () => clearTimeout(timer)
  }, [said])
  return (
    <div className="talk">
      <p className="talk-said" aria-live="polite">{said && fresh && <span className={said.mine ? 'is-mine' : undefined}><b>{said.mine ? t('Вы') : t('Соперник')}:</b> {SAY[said.no]}</span>}</p>
      <details>
        <summary>{t('Сказать')}</summary>
        <div className="choice">{SAY.map((x, i) => <button key={x} className="btn" onClick={(e) => { session.say(i); e.currentTarget.closest('details')!.open = false }}>{x}</button>)}</div>
      </details>
    </div>
  )
}

function Clock({ session, match, side, name }: { session: Session; match: Match; side: Side; name: string }) {
  const [, redraw] = useState(0)
  const runs = ticking(match) && turnOf(match) === side
  useEffect(() => {
    if (!runs) return
    const timer = setInterval(() => redraw((n) => n + 1), 100)
    return () => clearInterval(timer)
  }, [runs])
  const ms = session.remaining(side)
  // Последние десять секунд показываем с десятыми.
  const s = ms < 10_000 ? Math.floor(ms / 100) / 10 : Math.ceil(ms / 1000)
  const text = ms < 10_000 ? `0:0${s.toFixed(1)}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  return <div className={`${runs ? 'is-on' : ''}${ms < 20_000 ? ' is-low' : ''}`} role="timer" aria-label={`${name}: ${text}`}><span>{name}</span><b>{text}</b></div>
}
