import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Относительные пути: сайт можно выложить и в корень, и в подпапку.
export default defineConfig({ base: "./", plugins: [react()] })
