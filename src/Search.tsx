import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Icon'
import { t } from './i18n'
import { search } from './search'

/** Быстрый поиск по разделам, урокам и вариантам. */
export default function Search({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const found = useMemo(() => search(query), [query])

  useEffect(() => {
    dialog.current!.showModal()
  }, [])
  useEffect(() => {
    // Скобки нужны: в новых браузерах scrollIntoView возвращает промис, а React ждёт от эффекта функцию.
    dialog.current!.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [at, query])

  function go(to: string) {
    location.hash = to
    onClose()
  }

  return (
    <dialog ref={dialog} className="search" aria-label={t('Поиск')} onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}>
      <div className="search-field">
        <Icon name="search" />
        <input
          autoFocus
          role="combobox" aria-expanded="true" aria-controls="search-list" aria-activedescendant={found[at] && `search-${at}`}
          aria-label={t('Поиск')} placeholder={t('Дебют, приём или раздел')} value={query}
          onChange={(e) => { setQuery(e.target.value); setAt(0) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') setAt(Math.min(found.length - 1, at + 1))
            else if (e.key === 'ArrowUp') setAt(Math.max(0, at - 1))
            else if (e.key === 'Enter' && found[at]) go(found[at].href)
            else return
            e.preventDefault()
          }}
        />
        <button className="btn-close" aria-label={t('Закрыть')} onClick={onClose}><Icon name="close" /></button>
      </div>
      {found.length ? (
        <ul id="search-list" role="listbox" aria-label={t('Найдено')}>
          {found.map((x, i) => (
            <li key={`${x.href}${x.name}`} id={`search-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => go(x.href)}>
              <b>{x.name}</b><span>{x.note}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="search-none" role="status">{t('Ничего не нашлось. Попробуйте короче: «Каро», «вилка», «ладья».')}</p>
      )}
    </dialog>
  )
}
