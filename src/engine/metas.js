// Metas personales (CONTRACT.md §21 bis): objetivos que se miden SOLOS
// contra lo que ya registras — cero apuntes extra. Principios:
//  - Sin XP propio (economía cerrada; cumplirlas alimenta logros).
//  - Sin fechas límite ni cuentas atrás: el horizonte es etiqueta, no reloj.
//  - La meta de peso corporal es informativa como la báscula: se mide sobre
//    la media de los últimos días (la ventana que elijas) y JAMÁS genera
//    mensajes de alejamiento.
// Forma: estado.metas = [{ id, tipo: 'marca'|'peso'|'sesiones', ejercicioId?,
//   medida?, objetivo, inicial, horizonte, creadaEl, cumplidaEl }]

import { pesoReferencia } from './pesoMedia.js'
import { nombreEjercicio } from '../i18n/catalogo.js'
import { fmtMarca, fmtNum } from '../i18n/formato.js'
import { t } from '../i18n/idioma.js'

export function nombreHorizonte(id) {
  return {
    corto: t('Corto plazo', 'Short term'),
    medio: t('Medio plazo', 'Mid term'),
    largo: t('Largo plazo', 'Long term'),
  }[id] || id
}

export { pesoReferencia }

// Cómo se cuenta esa meta. Unas dominadas pueden perseguirse en kilos de
// lastre o en repeticiones: por eso las nuevas lo llevan escrito.
export function medidaDeMeta(estado, meta) {
  if (meta.medida) return meta.medida
  const ej = meta.tipo === 'marca' && estado.ejercicios.find((x) => x.id === meta.ejercicioId)
  return ej ? ej.medida : 'peso_reps'
}

// Un valor de esa meta con su unidad: «60 kg», «12 reps», «1:30», «50 entrenos».
export function fmtDeMeta(estado, meta, valor) {
  if (meta.tipo !== 'sesiones') return fmtMarca(medidaDeMeta(estado, meta), valor)
  return valor === 1 ? t('1 entreno', '1 workout') : t(`${fmtNum(valor)} entrenos`, `${fmtNum(valor)} workouts`)
}

export function valorActualDeMeta(estado, meta) {
  if (meta.tipo === 'sesiones') return estado.progreso.contadores.sesionesTotales
  if (meta.tipo === 'peso') return pesoReferencia(estado)
  const enKilos = medidaDeMeta(estado, meta) === 'peso_reps'
  const marcas = estado.sesiones
    .flatMap((s) => s.ejercicios)
    .filter((ej) => ej.ejercicioId === meta.ejercicioId)
    .flatMap((ej) => ej.series.map((s) => (enKilos ? s.pesoKg : s.reps)))
  return marcas.length > 0 ? Math.max(...marcas) : null
}

// { actual, pct 0-100, cumplida }. Sin datos aún: actual null y pct 0.
export function estadoDeMeta(estado, meta) {
  const actual = valorActualDeMeta(estado, meta)
  if (actual == null) return { actual: null, pct: 0, cumplida: false }
  const haciaAbajo = meta.objetivo < meta.inicial
  const cumplida = haciaAbajo ? actual <= meta.objetivo : actual >= meta.objetivo
  const rango = meta.objetivo - meta.inicial
  let pct = rango === 0 ? (cumplida ? 100 : 0) : Math.round(((actual - meta.inicial) / rango) * 100)
  pct = Math.max(0, Math.min(100, pct))
  if (cumplida) pct = 100
  return { actual, pct, cumplida }
}

export function nombreDeMeta(estado, meta) {
  const objetivo = fmtDeMeta(estado, meta, meta.objetivo)
  if (meta.tipo === 'sesiones') return t(`${objetivo} en total`, `${objetivo} in total`)
  if (meta.tipo === 'peso') return t(`Mi peso: ${objetivo}`, `My weight: ${objetivo}`)
  const ej = estado.ejercicios.find((x) => x.id === meta.ejercicioId)
  return `${ej ? nombreEjercicio(ej) : meta.ejercicioId}: ${objetivo}`
}

const HITOS = [10, 25, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000]

// Un objetivo razonable desde donde empezar a ajustar: un poco más de lo que
// ya haces. Para el peso, el de ahora: hacia dónde lo decide cada uno.
export function objetivoSugerido(estado, meta) {
  const actual = valorActualDeMeta(estado, meta) || 0
  if (meta.tipo === 'peso') return actual
  if (meta.tipo === 'sesiones') return HITOS.find((h) => h > actual) || actual + 250
  switch (medidaDeMeta(estado, meta)) {
    case 'reps': return actual + 3
    case 'tiempo': return actual + 5
    case 'segundos': return Math.ceil((actual + 15) / 5) * 5
    default: return actual === 0 ? 20 : Math.ceil((actual * 1.1) / 2.5) * 2.5
  }
}

// Ids de metas cuya condición ya se cumple y aún no están selladas.
export function metasRecienCumplidas(estado) {
  return (estado.metas || [])
    .filter((m) => !m.cumplidaEl && estadoDeMeta(estado, m).cumplida)
    .map((m) => m.id)
}

// Una meta que se selló por un apunte equivocado (un 800 que era un 80) vuelve
// a estar en marcha al corregirlo. Solo si es eso lo que la deshace: haberse
// alejado después de cumplirla no cuenta. Muta `estado`, que es la copia de
// trabajo del motor; `fecha` es la del apunte.
export function reabrirMetas(estado, antes, fecha) {
  if (!estado.metas) return
  estado.metas = estado.metas.map((m) => {
    const poreso = m.cumplidaEl && m.cumplidaEl >= fecha && estadoDeMeta(antes, m).cumplida && !estadoDeMeta(estado, m).cumplida
    return poreso ? { ...m, cumplidaEl: null } : m
  })
}

// La meta activa más cerca de cumplirse (para el susurro de Home).
export function metaMasCercana(estado) {
  const activas = (estado.metas || []).filter((m) => !m.cumplidaEl)
  if (!activas.length) return null
  let mejor = null
  for (const m of activas) {
    const st = estadoDeMeta(estado, m)
    if (!mejor || st.pct > mejor.st.pct) mejor = { meta: m, st }
  }
  return mejor
}
