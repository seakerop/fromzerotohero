import { useState } from 'react'
import { entregarFichero, prepararCopia } from '../db/copia.js'
import { claveDia } from '../engine/fechas.js'
import { t } from '../i18n/idioma.js'

// Guardar una copia desde cualquier pantalla. A veces, con muchas fotos, el
// móvil exige un segundo toque para abrir la hoja de compartir: `texto` lo
// dice en el propio botón, y ese toque termina el trabajo.
export function useCopia({ estado, actualizarEstado, avisar }) {
  const [preparando, setPreparando] = useState(false)
  const [enEspera, setEnEspera] = useState(null) // la copia que espera ese toque
  // Si entre tanto has apuntado algo más, ya no vale: hay que hacer otra.
  const lista = enEspera && enEspera.de === estado ? enEspera : null

  async function guardar() {
    if (preparando) return
    setPreparando(true)
    try {
      const copia = lista || { de: estado, ...(await prepararCopia(estado)) }
      const resultado = await entregarFichero(copia.fichero)
      setEnEspera(resultado === 'pendiente' ? copia : null)
      if (resultado !== 'guardada') return
      actualizarEstado((e) => ({ ...e, ajustes: { ...e.ajustes, ultimaCopia: claveDia() } }))
      avisar(copia.sinFotos
        ? t('Copia guardada, pero sin las fotos: pesaban demasiado.', 'Backup saved, but without the photos: they were too heavy.')
        : t('Copia guardada. Ponla en un sitio seguro.', 'Backup saved. Keep it somewhere safe.'))
    } catch (error) {
      console.error(error)
      avisar(t('No se ha podido guardar la copia', 'The backup could not be saved'), 'error')
    } finally {
      setPreparando(false)
    }
  }

  function texto(normal) {
    if (preparando) return t('Preparando…', 'Preparing…')
    return lista ? t('Lista: toca otra vez', 'Ready: tap again') : normal
  }

  return { guardar, texto }
}
