// Leer lo que se escribe a mano.

const PASOS_MAX = 200000
const LIMITES_KG = [25, 350]
const LIMITES_CM = [10, 250]

// Con coma o con punto; NaN si no es un número. En lo que se cuenta de uno en
// uno, «8.500», «8,500» y «8 500» son ocho mil quinientos.
export function leerNumero(texto, { entero = false } = {}) {
  const limpio = texto.trim()
  if (!limpio) return NaN
  const n = Number((entero ? limpio.replace(/[.,\s](?=\d{3}(?!\d))/g, '') : limpio).replace(',', '.'))
  return entero ? Math.round(n) : n
}

// null si no es un dato creíble.
function decimal(texto, [min, max]) {
  const n = Math.round(leerNumero(texto) * 10) / 10
  return n >= min && n <= max ? n : null
}

export const leerKg = (texto) => decimal(texto, LIMITES_KG)
export const leerCm = (texto) => decimal(texto, LIMITES_CM)

export function leerPasos(texto) {
  const n = leerNumero(texto, { entero: true })
  return n >= 0 && n <= PASOS_MAX ? n : null
}
