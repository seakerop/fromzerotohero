import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { pluginSW } from './scripts/plugin-sw.mjs'

// Fecha y hora de la compilación: identifica la versión en toda la app.
const VERSION = new Date().toISOString().slice(0, 16)

export default defineConfig({
  // Base relativa: la app funciona igual en raíz (dev/LAN) que bajo una
  // subruta como GitHub Pages (seakerop.github.io/fromzerotohero/).
  base: './',
  plugins: [react(), pluginSW(VERSION)],
  define: { __VERSION__: JSON.stringify(VERSION) },
  server: { port: 5177, host: true },
  test: { environment: 'node' },
})
