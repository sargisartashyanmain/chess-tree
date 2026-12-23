import { Backdrop } from '../Backdrop'
import { CLASSICS } from '../classics'
import { Icon } from '../Icon'
import { t } from '../i18n'
import LiveGame from '../LiveGame'
import { recordClassic, useProgress } from '../progress'
import { nb } from '../text'

/** Великие партии: список сцен или одна партия, которая играет сама. */
export default function Classics({ route: [, id] }: { route: string[] }) {
  const { classics } = useProgress()
  const open = CLASSICS.find((c) => c.id === id)
  if (open) {
    const next = CLASSICS[(CLASSICS.indexOf(open) + 1) % CLASSICS.length]
    return (
      <main className="page classic">
        <a className="back" href="#/classics"><Icon name="back" />{t('Великие партии')}</a>
        <header className="classic-head">
          <Backdrop id={open.id} />
          <h1>{open.name}</h1>
        </header>
        <p className="lead">{nb(open.about)}</p>
        <LiveGame key={open.id} classic={open} onEnd={() => recordClassic(open.id)} />
        <p className="meta footer">
          {classics[open.id] && <a href="#/me">{t('Наклейка в альбоме')}</a>}
          <a href={`#/classics/${next.id}`}>{t('Следующая партия:')} {next.name}</a>
        </p>
      </main>
    )
  }
  return (
    <main className="page">
      <h1>{t('Великие партии')}</h1>
      <p className="lead">{nb(t('Партия играет сама, а главные ходы объяснены. Досмотрите до мата и получите наклейку в альбом.'))}</p>
      <ul className="scenes">
        {CLASSICS.map((c) => (
          <li key={c.id}>
            <a href={`#/classics/${c.id}`}>
              <Backdrop id={c.id} />
              <span><b>{c.name}</b><small>{nb(c.who)}</small>{nb(c.about)}{classics[c.id] && <em><Icon name="check" />{t('досмотрено')}</em>}</span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}
