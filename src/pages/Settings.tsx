import { useState, type ReactNode } from 'react'
import Board from '../Board'
import { LANGS, lang, setLanguage, t, type Lang } from '../i18n'
import { BOARDS, COORDS, FESTIVE, PIECES, SPEEDS, THEMES, VIEWS, setLook, useLook, type Look } from '../look'
import { SETS } from '../pieces'
import { RatingsToggle } from '../RatingsToggle'
import { playSound, setSound, soundOn } from '../sound'
import { nb } from '../text'

const POSITION = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5'

function Group({ name, children }: { name: string; children: ReactNode }) {
  return <fieldset><legend>{name}</legend><div className="choice">{children}</div></fieldset>
}

export default function Settings() {
  const look = useLook()
  const [sound, turn] = useState(soundOn)
  const buttons = <K extends keyof Look>(key: K, names: Record<Look[K], string>) =>
    (Object.keys(names) as Look[K][]).map((x) => <button key={x} type="button" className="btn" aria-pressed={look[key] === x} onClick={() => setLook({ [key]: x })}>{names[x]}</button>)

  return (
    <main className="page settings">
      <h1>{t('Настройки')}</h1>
      <p className="lead">{nb(t('Всё меняется сразу и запоминается в этом браузере.'))}</p>
      <div className="play-grid">
        <div className="setup">
          <Group name={t('Тема')}>{buttons('theme', THEMES)}</Group>
          <Group name={t('Доска')}>
            {(Object.keys(BOARDS) as Look['board'][]).map((x) => (
              <button key={x} type="button" className="btn with-sample" aria-pressed={look.board === x} onClick={() => setLook({ board: x })}>
                <i aria-hidden="true" style={{ background: `conic-gradient(${BOARDS[x].colors[1]} 25%, ${BOARDS[x].colors[0]} 0 50%, ${BOARDS[x].colors[1]} 0 75%, ${BOARDS[x].colors[0]} 0)` }} />{BOARDS[x].name}
              </button>
            ))}
          </Group>
          <Group name={t('Вид доски')}>{buttons('view', VIEWS)}</Group>
          <Group name={t('Фигуры')}>
            {(Object.keys(PIECES) as Look['pieces'][]).map((x) => (
              <button key={x} type="button" className="btn with-sample" aria-pressed={look.pieces === x} onClick={() => setLook({ pieces: x })}>
                <span className="icon" aria-hidden="true">{SETS[x].bN()}</span>{PIECES[x]}
              </button>
            ))}
          </Group>
          <Group name={t('Буквы и цифры на доске')}>{buttons('coords', COORDS)}</Group>
          <Group name={t('Праздничное оформление')}>{buttons('festive', FESTIVE)}</Group>
          <Group name={t('Движение фигур')}>{buttons('speed', SPEEDS)}</Group>
          <fieldset>
            <legend>{t('Звук и подсказки')}</legend>
            <label className="switch"><input type="checkbox" checked={sound} onChange={(e) => { setSound(e.target.checked); turn(e.target.checked); playSound('move') }} />{t('Звуки ходов и ответов')}</label><br />
            <RatingsToggle label={t('Оценивать ходы значками')} />
          </fieldset>
          <label>
            <span>{t('Язык')}</span>
            <select value={lang} onChange={(e) => setLanguage(e.target.value as Lang)}>
              {Object.entries(LANGS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
          </label>
          <p><a className="btn" href="#/tour">{t('Познакомиться с сайтом')}</a></p>
        </div>
        <Board fen={POSITION} active={false} selected={null} onSelect={() => {}} onMove={() => false} />
      </div>
    </main>
  )
}
