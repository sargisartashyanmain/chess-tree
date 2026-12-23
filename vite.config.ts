import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const hash = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex').slice(0, 12)

/** Собирает sw.js со списком всех файлов сайта, кроме движка: он сохраняется при первом использовании. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const icons = ['manifest.webmanifest', 'icons/192.png', 'icons/512.png', 'icons/180.png', 'icons/logo.svg']
      const files = Object.keys(bundle).filter((f) => f !== 'index.html' && !f.endsWith('.map')).sort()
      const page = bundle['index.html']
      const version = hash(readFileSync('scripts/sw.js', 'utf8') + files.join() + (page?.type === 'asset' ? page.source : '') + icons.map((f) => hash(readFileSync(`public/${f}`))).join())
      const code = readFileSync('scripts/sw.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__ENGINE__', hash(readFileSync('public/engine/stockfish-19-lite-single.wasm')))
        .replace('__FILES__', JSON.stringify(['./', ...files, ...icons]))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: code })
    },
  }
}

/** Какая страница нужна первой, видно по адресу. Просим её файлы сразу, а не после того, как загрузится предыдущий. */
const FIRST: Record<string, string> = { '': 'Home', gambits: 'Routes', middlegame: 'Routes', endgame: 'Routes', puzzles: 'Routes', play: 'Play', friend: 'Friend', roadmap: 'Roadmap' }
function preload(): Plugin {
  return {
    name: 'preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return
        const chunks = Object.values(bundle).filter((c) => c.type === 'chunk')
        const all = (file: string, seen = new Set<string>()): Set<string> => {
          if (seen.has(file)) return seen
          seen.add(file)
          for (const next of chunks.find((c) => c.fileName === file)?.imports ?? []) all(next, seen)
          return seen
        }
        const of = (path: string) => {
          const chunk = chunks.find((c) => c.facadeModuleId?.endsWith(path) || c.moduleIds.some((m) => m.endsWith(path)))
          if (!chunk) throw new Error(`Нет файла для ${path}`)
          return [...all(chunk.fileName)]
        }
        const app = of('/src/App.tsx')
        const pages = Object.fromEntries(Object.entries(FIRST).map(([key, name]) => [key, of(`/src/pages/${name}.tsx`).filter((f) => !app.includes(f))]))
        const words = { en: of('/i18n/en.json'), es: of('/i18n/es.json') }
        const code = `(function(){var p=${JSON.stringify(pages)},w=${JSON.stringify(words)},l;try{l=localStorage.getItem('chess-lang')}catch(e){}
if(!l)l=(navigator.languages||[]).map(function(x){return x.slice(0,2)}).find(function(x){return x==='ru'||w[x]})||'en';
${JSON.stringify(app)}.concat(p[location.hash.split('/')[1]||'']||[],w[l]||[]).forEach(function(f){var e=document.createElement('link');e.rel='modulepreload';e.href='./'+f;document.head.appendChild(e)})})()`
        return html.replace('</title>', `</title>\n    <script>${code}</script>`)
      },
    },
  }
}

// Относительные пути: сайт можно выложить и в корень, и в подпапку.
export default defineConfig({ base: './', plugins: [react(), preload(), offline()], test: { exclude: ['e2e/**', 'e2e-account/**', 'node_modules/**'] } })
