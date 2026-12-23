import { t } from './i18n'
import { install, installed, useInstall } from './install'
import { nb } from './text'

export default function InstallApp() {
  const offer = useInstall()
  if (installed()) return null
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  return (
    <section>
      <h2>{t('Установка на телефон')}</h2>
      <p className="lead">
        {nb(t('Сайт можно добавить на главный экран: он откроется как приложение и будет работать без интернета.'))}{' '}
        {!offer && nb(apple
          ? t('В Safari нажмите «Поделиться», затем «На экран „Домой“».')
          : t('Откройте меню браузера и выберите «Установить» или «Добавить на главный экран».'))}
      </p>
      {offer && <button className="btn btn-main" onClick={install}>{t('Установить')}</button>}
    </section>
  )
}
