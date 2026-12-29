// Exportar e importar el estado como JSON (CONTRACT.md §6).
// Las fotos viven en su propio almacén: en la copia van aparte, en base64, y
// `cuerpo.fotos` sale vacío.

import { t } from '../i18n/idioma.js'
import { conFecha, esObjeto, migrar } from './db.js'

// Devuelve un JSON legible {app:'fzth', version, exportadoEl, estado}.
// `exportadoEl` lo pasa el caller; si no lo pasa, se usa el instante actual.
export function exportarJSON(estado, exportadoEl = new Date().toISOString()) {
  const limpio = migrar(estado)
  const sinFotos = { ...limpio, cuerpo: { ...limpio.cuerpo, fotos: [] } }
  return JSON.stringify(
    { app: 'fzth', version: sinFotos.version, exportadoEl, estado: sinFotos },
    null,
    2
  )
}

function leerEnvoltorio(texto) {
  let envoltorio = null
  try {
    envoltorio = JSON.parse(texto)
  } catch {
    // Ni siquiera es JSON: lo rechaza la comprobación de abajo.
  }
  if (!esObjeto(envoltorio) || envoltorio.app !== 'fzth') {
    throw new Error(t(
      'Este archivo no es una copia de FromZeroToHero.',
      'This file is not a FromZeroToHero backup.'
    ))
  }
  if (envoltorio.version !== 1) {
    throw new Error(t(
      'La copia es de una versión más nueva que esta app. Actualízala y vuelve a probar.',
      'The backup comes from a newer version than this app. Update it and try again.'
    ))
  }
  return envoltorio
}

// Valida el texto de una copia y devuelve el estado ya migrado.
// Lanza Error con un mensaje para enseñar tal cual si el archivo no vale.
export function importarJSON(texto) {
  const { estado: bruto } = leerEnvoltorio(texto)
  if (!esObjeto(bruto)) {
    throw new Error(t('La copia está vacía.', 'The backup is empty.'))
  }
  for (const campo of ['ejercicios', 'rutinas', 'sesiones', 'pasos']) {
    if (bruto[campo] != null && !Array.isArray(bruto[campo])) {
      throw new Error(t(`Los datos de la copia están dañados (${campo}).`, `The backup data is damaged (${campo}).`))
    }
  }
  for (const campo of ['perfil', 'baseline', 'ajustes', 'progreso', 'cuerpo']) {
    if (bruto[campo] != null && !esObjeto(bruto[campo])) {
      throw new Error(t(`Los datos de la copia están dañados (${campo}).`, `The backup data is damaged (${campo}).`))
    }
  }

  const estado = migrar(bruto)
  if (!estado.perfil || typeof estado.perfil.apodo !== 'string' || !estado.perfil.apodo.trim()) {
    throw new Error(t('La copia no contiene ningún personaje.', 'The backup has no character in it.'))
  }
  return estado
}

// Copia completa: igual que exportarJSON pero con las fotos serializadas en
// base64 (las prepara db/fotos.serializarFotos) en el campo `fotos`.
export function exportarJSONConFotos(estado, fotosSerializadas, exportadoEl = new Date().toISOString()) {
  const limpio = migrar(estado)
  const sinBlobs = { ...limpio, cuerpo: { ...limpio.cuerpo, fotos: [] } }
  // Sin sangrado: con fotos en base64 el pretty-print duplicaría megas en
  // memoria (y en disco) para nada.
  return JSON.stringify({
    app: 'fzth',
    version: sinBlobs.version,
    exportadoEl,
    estado: sinBlobs,
    fotos: fotosSerializadas,
  })
}

// Lee una copia y devuelve { estado, fotos }. Las antiguas no traen fotos.
// Quien la recupera ya tiene una copia guardada: la de esa fecha.
export function importarCopia(texto) {
  const estado = importarJSON(texto)
  const { fotos, exportadoEl } = leerEnvoltorio(texto)
  if (/^\d{4}-\d{2}-\d{2}/.test(exportadoEl)) estado.ajustes.ultimaCopia = exportadoEl.slice(0, 10)
  return {
    estado,
    fotos: Array.isArray(fotos) ? fotos.filter((f) => conFecha(f) && typeof f.datos === 'string') : [],
  }
}
