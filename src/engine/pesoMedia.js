// Peso corporal suavizado por DÍAS de calendario, no por registros: siete
// apuntes pueden ser una semana o dos meses, y entonces la línea no significa
// lo mismo para cada persona. La ventana se elige (una semana, dos o un mes).

import { diasEntre } from './fechas.js'

export const VENTANAS_PESO = [7, 14, 30]
const VENTANA_PESO_DEFECTO = 14

export function ventanaPesoDe(estado) {
  const v = estado && estado.ajustes ? estado.ajustes.ventanaPesoDias : null
  return VENTANAS_PESO.includes(v) ? v : VENTANA_PESO_DEFECTO
}

// [{ fecha, kg, media }]: media de los registros de los últimos `dias` días,
// ese incluido. null mientras solo haya uno (una media de uno no es media).
export function pesosConMedia(estado, dias = ventanaPesoDe(estado)) {
  const pesos = [...estado.cuerpo.pesos].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
  return pesos.map((p, i) => {
    let suma = 0
    let n = 0
    for (let j = i; j >= 0 && diasEntre(pesos[j].fecha, p.fecha) < dias; j--) {
      suma += pesos[j].kg
      n += 1
    }
    return { fecha: p.fecha, kg: p.kg, media: n < 2 ? null : Math.round((suma / n) * 10) / 10 }
  })
}

// Peso de referencia para las metas: la última media o, si aún no hay, el
// último registro.
export function pesoReferencia(estado) {
  const serie = pesosConMedia(estado)
  if (serie.length === 0) return null
  const ultimo = serie[serie.length - 1]
  return ultimo.media ?? ultimo.kg
}
