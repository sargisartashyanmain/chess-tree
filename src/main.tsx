import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/golos-text'
import '@fontsource-variable/podkova'
import './styles.css'
import { loadLanguage } from './i18n'
import { startLook } from './look'
import { startOffline } from './install'
import { startSound } from './sound'

// Сначала словарь, потом сайт: уроки собираются сразу на нужном языке.
await loadLanguage()
const { default: App } = await import('./App')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
startOffline()
startSound()
