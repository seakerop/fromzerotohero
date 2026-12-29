// Plugin de Vite: marca el index.html con la versión y escribe dist/sw.js con
// la lista exacta de ficheros que se acaban de compilar.

import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const DIBUJOS = 'img/ejercicios/'
const FUERA = new Set(['index.html', 'sw.js', 'compartir.png'])

function listar(carpeta, dentro = '') {
  return readdirSync(join(carpeta, dentro), { withFileTypes: true }).flatMap((x) => {
    const ruta = dentro ? `${dentro}/${x.name}` : x.name
    return x.isDirectory() ? listar(carpeta, ruta) : [ruta]
  })
}

export function pluginSW(version) {
  let raiz
  let salida
  return {
    name: 'fzth-sw',
    apply: 'build',
    configResolved(config) {
      raiz = config.root
      salida = resolve(config.root, config.build.outDir)
    },
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { name: 'version', content: version }, injectTo: 'head' }]
    },
    closeBundle() {
      const todos = listar(salida).filter((f) => !FUERA.has(f)).sort()
      const dibujos = todos.filter((f) => f.startsWith(DIBUJOS))
      const ficheros = todos.filter((f) => !f.startsWith(DIBUJOS))
      const huella = createHash('sha1')
      for (const f of dibujos) huella.update(f).update(readFileSync(join(salida, f)))
      const codigo = readFileSync(join(raiz, 'src/sw.plantilla.js'), 'utf8')
        .replace('__VERSION__', version)
        .replace('__FICHEROS__', JSON.stringify(ficheros))
        .replace('__DIBUJOS__', JSON.stringify(dibujos))
        .replace('__HUELLA_DIBUJOS__', huella.digest('hex').slice(0, 10))
      writeFileSync(join(salida, 'sw.js'), codigo)
    },
  }
}
