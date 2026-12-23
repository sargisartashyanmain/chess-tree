import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const hash = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex').slice(0, 12)

/** Собирает sw.js со списком всех файлов сайта, кроме движка: он сохраняется при первом использовании. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const icons = ['manifest.webmanifest', 'icons/192.png', 'icons/512.png', 'icons/180.png']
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

// Относительные пути: сайт можно выложить и в корень, и в подпапку.
export default defineConfig({ base: './', plugins: [react(), offline()] })
