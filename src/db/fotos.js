// Fotos de progreso: los blobs viven en el store `fotos` de IndexedDB y el
// estado solo guarda metadatos { id, fecha, tipo } (CONTRACT.md §6).

import { enTransaccion } from './db.js'

const STORE_FOTOS = 'fotos'

function generarId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return `foto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// Guarda el blob de una foto y devuelve el id para referenciarla en el estado.
export async function guardarFoto({ fecha, tipo, blob }) {
  const id = generarId()
  await enTransaccion(STORE_FOTOS, 'readwrite', (store) => store.put({ id, fecha, tipo, blob }))
  return id
}

// Recupera el blob de una foto, o null si no existe.
export async function cargarFoto(id) {
  const registro = await enTransaccion(STORE_FOTOS, 'readonly', (store) => store.get(id))
  return registro && registro.blob != null ? registro.blob : null
}

// Borra una foto. Si el id no existe, no pasa nada.
export async function borrarFoto(id) {
  await enTransaccion(STORE_FOTOS, 'readwrite', (store) => store.delete(id))
}

// --- Fotos en la copia de seguridad (base64) ---
// Antes el export las excluía y cambiar de móvil las perdía para siempre.

const TROZO = 0x8000

export async function serializarFotos(metadatos) {
  const salida = []
  for (const m of metadatos || []) {
    const blob = await cargarFoto(m.id)
    if (!blob) continue
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let bin = ''
    for (let i = 0; i < bytes.length; i += TROZO) {
      bin += String.fromCharCode(...bytes.subarray(i, i + TROZO))
    }
    salida.push({ id: m.id, fecha: m.fecha, tipo: m.tipo, mime: blob.type || 'image/jpeg', datos: btoa(bin) })
  }
  return salida
}

function blobDe({ datos, mime }) {
  try {
    const bin = atob(datos)
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    return new Blob([bytes], { type: mime || 'image/jpeg' })
  } catch {
    return null // una foto corrupta no tumba el resto
  }
}

// Restaura las fotos de una copia y devuelve los metadatos con sus ids nuevos
// (para escribirlos en estado.cuerpo.fotos). Si no caben todas, no deja ninguna:
// serían megas ocupados que ya nadie podría ver ni borrar.
export async function restaurarFotos(serializadas) {
  const metadatos = []
  try {
    for (const f of serializadas) {
      const blob = blobDe(f)
      if (!blob) continue
      const foto = { fecha: f.fecha, tipo: f.tipo || 'frente' }
      metadatos.push({ id: await guardarFoto({ ...foto, blob }), ...foto })
    }
  } catch (error) {
    await borrarFotos(metadatos)
    throw error
  }
  return metadatos
}

// Mejor esfuerzo: que una no se deje borrar no impide borrar las demás.
export async function borrarFotos(metadatos) {
  await Promise.allSettled(metadatos.map((f) => borrarFoto(f.id)))
}
