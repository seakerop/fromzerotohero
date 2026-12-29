// Guardar y recuperar una copia completa, fotos incluidas. Lo usan Ajustes,
// el recordatorio de Inicio, la bienvenida y la pantalla de fallo.

import { claveDia } from '../engine/fechas.js'
import { ponerAlDia } from '../engine/puestaAlDia.js'
import { entregar, sePuedeCompartir } from '../entregar.js'
import { t } from '../i18n/idioma.js'
import { estaInstalada, sistema } from '../pwa.js'
import { guardarEstado, leerEstadoCrudo, migrar } from './db.js'
import { exportarJSON, exportarJSONConFotos, importarCopia } from './exportar.js'
import { borrarFotos, restaurarFotos, serializarFotos } from './fotos.js'

function comoFichero(texto) {
  return new File([texto], `fromzerotohero-${claveDia()}.json`, { type: 'application/json' })
}

// { fichero, sinFotos }: si las fotos no caben en memoria, antes una copia
// sin ellas que ninguna copia.
export async function prepararCopia(estado) {
  const hoy = claveDia()
  const fotos = estado.cuerpo.fotos
  if (fotos.length === 0) return { fichero: comoFichero(exportarJSON(estado, hoy)), sinFotos: false }
  try {
    return { fichero: comoFichero(exportarJSONConFotos(estado, await serializarFotos(fotos), hoy)), sinFotos: false }
  } catch {
    return { fichero: comoFichero(exportarJSON(estado, hoy)), sinFotos: true }
  }
}

// En el navegador basta con descargarla; en iOS y en la app instalada es poco
// fiable y va mejor la hoja de compartir.
function convieneCompartir(fichero) {
  return (sistema() === 'ios' || estaInstalada()) && sePuedeCompartir(fichero)
}

// 'guardada' | 'cancelada' | 'pendiente' (hace falta otro toque).
export async function entregarFichero(fichero) {
  const resultado = await entregar(fichero, {
    titulo: t('Copia de FromZeroToHero', 'FromZeroToHero backup'),
    compartir: convieneCompartir(fichero),
  })
  return resultado === 'compartida' || resultado === 'descargada' ? 'guardada' : resultado
}

// Lee el fichero elegido: { estado, fotos }. Lanza con un mensaje entendible.
export async function leerCopia(fichero) {
  const copia = importarCopia(await fichero.text())
  return { ...copia, estado: ponerAlDia(copia.estado) }
}

// Deja la copia puesta en el dispositivo y devuelve el estado. Las fotos de
// antes salen al final, con lo nuevo ya guardado: si algo falla a mitad, todo
// sigue como estaba. Una copia sin fotos no borra las que haya aquí.
export async function aplicarCopia({ estado, fotos }) {
  const fotosAnteriores = migrar(await leerEstadoCrudo()).cuerpo.fotos
  const nuevas = await restaurarFotos(fotos)
  const cambian = nuevas.length > 0
  const listo = { ...estado, cuerpo: { ...estado.cuerpo, fotos: cambian ? nuevas : fotosAnteriores } }
  try {
    await guardarEstado(listo)
  } catch (error) {
    await borrarFotos(nuevas)
    throw error
  }
  if (cambian) await borrarFotos(fotosAnteriores)
  return listo
}

// Para cuando algo se rompe: lo que haya en la base de datos, tal cual y sin
// fotos. Además de lo de entregarFichero, 'vacia' si no hay nada.
export async function copiaDeEmergencia() {
  const estado = await leerEstadoCrudo()
  return estado ? entregarFichero(comoFichero(exportarJSON(estado, claveDia()))) : 'vacia'
}
