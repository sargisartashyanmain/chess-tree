import { useEffect, useState } from 'react'
import { loadCloud, useAccount, type Sync } from './account'
import Avatar from './Avatar'
import type { Trouble } from './cloud'
import { t } from './i18n'
import { nb } from './text'

type Cloud = Awaited<ReturnType<typeof loadCloud>>

const G = () => (
  <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path fill="#4285F4" d="M45.100 24.500c0-1.600-.1-2.700-.4-3.900H24v7.100h12.100c-.2 1.800-1.600 4.400-4.500 6.200l6.500 5c4.300-3.900 7-9.700 7-14.400z" />
    <path fill="#34A853" d="M24 46c5.900 0 10.900-2 14.500-5.300l-6.900-5.400c-1.800 1.300-4.300 2.200-7.600 2.200-5.800 0-10.700-3.800-12.500-9.100l-7.100 5.500C8 41.100 15.400 46 24 46z" />
    <path fill="#FBBC05" d="M11.500 28.400c-.5-1.400-.7-2.900-.7-4.400s.3-3 .7-4.400l-7.100-5.500C2.900 17.100 2 20.400 2 24s.9 6.900 2.400 9.900z" />
    <path fill="#EA4335" d="M24 10.500c4.100 0 6.900 1.800 8.500 3.300l6.200-6C34.900 4.200 29.900 2 24 2 15.400 2 8 6.900 4.400 14.100l7.100 5.500C13.300 14.300 18.200 10.500 24 10.500z" />
  </svg>
)

const troubles = (): Record<Trouble, string> => ({
  closed: '',
  blocked: t('Браузер не открыл окно входа. Разрешите всплывающие окна для этого сайта и нажмите ещё раз.'),
  network: t('Нет связи. Проверьте интернет и попробуйте ещё раз.'),
  other: t('Не получилось. Попробуйте ещё раз через минуту.'),
})
const states = (): Record<Sync, string> => ({
  off: t('Подключаемся…'),
  waiting: t('Новое отправим в аккаунт в течение минуты.'),
  saving: t('Сохраняем…'),
  saved: t('Прогресс сохранён в аккаунте.'),
  offline: t('Нет связи. Прогресс на этом устройстве, отправим его позже.'),
  failed: t('Прогресс пока не сохранился в аккаунте. На этом устройстве он цел.'),
  old: t('Вышла новая версия сайта. Обновите страницу, чтобы прогресс сохранялся.'),
})

/** Вход через Google и состояние аккаунта. */
export default function AccountPanel() {
  const { user, sync } = useAccount()
  // Загружаем заранее: окно входа должно открыться сразу по нажатию.
  const [cloud, setCloud] = useState<Cloud | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [tries, setTries] = useState(0)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    let gone = false
    loadCloud().then((c) => !gone && (setCloud(c), setMissing(false)), () => !gone && setMissing(true))
    return () => void (gone = true)
  }, [tries])

  async function run(act: () => Promise<string>) {
    setBusy(true)
    setNote('')
    setNote(await act())
    setBusy(false)
  }
  const signIn = () => run(async () => {
    const problem = await cloud!.signIn()
    return problem ? troubles()[problem] : ''
  })
  const leave = () => run(async () => ((await cloud!.leave()) ? t('Вы вышли. Прогресс ждёт в аккаунте.') : t('Вы вышли, но прогресс не успел сохраниться. Он остался на этом устройстве.')))
  const erase = () => {
    if (!window.confirm(t('Удалить аккаунт и весь сохранённый в нём прогресс? Вернуть их не получится. В этом браузере прогресс останется.'))) return
    void run(async () => {
      const problem = await cloud!.erase()
      return problem ? troubles()[problem] : t('Аккаунт удалён.')
    })
  }

  return (
    <section className="account" aria-label={t('Аккаунт')}>
      {user ? (
        <>
          <Avatar user={user} />
          <div className="account-who">
            <b>{user.name || user.email}</b>
            {user.name && <span>{user.email}</span>}
            <span role="status">{nb(note || states()[sync])}</span>
          </div>
          <div className="account-do">
            {['waiting', 'offline', 'failed'].includes(sync) && <button className="btn" disabled={!cloud || busy} onClick={() => cloud!.syncNow()}>{t('Сохранить сейчас')}</button>}
            {sync === 'old' && <button className="btn btn-main" onClick={() => location.reload()}>{t('Обновить страницу')}</button>}
            <button className="btn" disabled={!cloud || busy} onClick={leave}>{t('Выйти')}</button>
          </div>
          <details>
            <summary>{t('Об аккаунте')}</summary>
            <p>{nb(t('Рейтинг, уроки, сад и репертуар одинаковы на всех устройствах, где вы вошли. Оформление и звук у каждого устройства свои.'))}</p>
            <p>{nb(t('После выхода прогресс исчезнет с этого устройства, но останется в аккаунте.'))}</p>
            <button className="btn" disabled={!cloud || busy} onClick={erase}>{t('Удалить аккаунт')}</button>
          </details>
        </>
      ) : (
        <>
          <div className="account-who">
            <b>{t('Сохраните прогресс в аккаунте')}</b>
            <span>{nb(t('Войдите, и рейтинг, уроки и сад будут одинаковы на телефоне и компьютере. То, что вы уже сделали здесь, перейдёт в аккаунт.'))}</span>
            <span role="status">{nb(note || (missing ? troubles().network : ''))}</span>
          </div>
          <div className="account-do">
            {missing
              ? <button className="btn" onClick={() => setTries(tries + 1)}>{t('Попробовать ещё раз')}</button>
              : <button className="btn btn-google" disabled={!cloud || busy} onClick={signIn}><G />{t('Войти через Google')}</button>}
            <a href="#/privacy">{t('Какие данные хранит сайт')}</a>
          </div>
        </>
      )}
    </section>
  )
}
