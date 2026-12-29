// Sacar un fichero de la app: con la hoja de compartir del móvil (en iOS es
// la única vía fiable: ofrece «Guardar en Archivos») o como descarga normal.

function descargar(fichero) {
  const url = URL.createObjectURL(fichero)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = fichero.name
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export const sePuedeCompartir = (fichero) => Boolean(navigator.canShare && navigator.canShare({ files: [fichero] }))

// 'compartida' | 'descargada' | 'cancelada' | 'pendiente'. «Pendiente»: el
// móvil exige otro toque para abrir la hoja, porque preparar el fichero ha
// tardado demasiado desde el primero.
export async function entregar(fichero, { titulo, compartir = sePuedeCompartir(fichero) }) {
  if (!compartir) {
    descargar(fichero)
    return 'descargada'
  }
  try {
    await navigator.share({ files: [fichero], title: titulo })
    return 'compartida'
  } catch (error) {
    if (error && error.name === 'AbortError') return 'cancelada'
    if (error && error.name === 'NotAllowedError') return 'pendiente'
    descargar(fichero)
    return 'descargada'
  }
}
