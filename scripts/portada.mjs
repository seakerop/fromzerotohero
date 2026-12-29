// Dibuja public/compartir.png, la imagen que sale al mandar el enlace.
// Usa los árboles de la propia app: node scripts/portada.mjs

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { createServer } from 'vite'

const ANCHO = 1200
const ALTO = 630
const TITULO = "Georgia, 'Times New Roman', serif"

// [día de camino, mes, tamaño]
const ARBOLES = [[8, 3, 150], [36, 4, 176], [100, 7, 204], [215, 5, 234], [460, 8, 268]]

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { default: Avatar } = await vite.ssrLoadModule('/src/components/Avatar.jsx')

const hueco = (ANCHO - 2 * 58 - ARBOLES.reduce((n, [, , tam]) => n + tam, 0)) / (ARBOLES.length - 1)
let x = 58
const arboles = ARBOLES.map(([dias, mes, tam]) => {
  const svg = renderToStaticMarkup(createElement(Avatar, { dias, mes, tam }))
  const colocado = svg.replace('<svg ', `<svg x="${x}" y="${566 - tam}" `)
  x += tam + hueco
  return colocado
})
await vite.close()

const portada = `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}" viewBox="0 0 ${ANCHO} ${ALTO}">
  <defs><linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#1a1420"/><stop offset="0.5" stop-color="#0c0e13"/><stop offset="1" stop-color="#101a24"/>
  </linearGradient></defs>
  <rect width="${ANCHO}" height="${ALTO}" fill="url(#fondo)"/>
  <rect x="22" y="22" width="${ANCHO - 44}" height="${ALTO - 44}" rx="18" fill="none" stroke="#d9a441" stroke-opacity="0.45" stroke-width="2"/>
  <text x="600" y="150" text-anchor="middle" font-family="${TITULO}" font-size="88" font-weight="700" fill="#f0c86e">FromZeroToHero</text>
  <text x="600" y="212" text-anchor="middle" font-family="${TITULO}" font-size="33" fill="#e8e4d8">Tu progreso en el gimnasio, contado como una aventura</text>
  ${arboles.join('\n  ')}
</svg>`

const { size } = await sharp(Buffer.from(portada)).png({ compressionLevel: 9 }).toFile('public/compartir.png')
console.log(`public/compartir.png: ${Math.round(size / 1024)} kB`)
