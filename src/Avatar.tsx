import { useState } from 'react'
import type { User } from './account'

/** Фото из Google, а без него — первая буква имени. */
export default function Avatar({ user }: { user: User }) {
  const [broken, setBroken] = useState('')
  return (
    <span className="avatar" aria-hidden="true">
      {user.photo && broken !== user.photo ? <img src={user.photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(user.photo)} /> : (user.name || user.email || '?')[0].toUpperCase()}
    </span>
  )
}
