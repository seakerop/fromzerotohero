// Stats derivadas (CONTRACT.md §10): 5 a 99, recalculadas siempre desde
// perfil + baseline + lo que has hecho. Suben deprisa al principio y cada vez
// más despacio: el 99 es cosa de años, no de un trimestre.
//
//   stat = suelo + (99 - suelo) × (1 - e^(-puntos / RITMO))
//
// `suelo` es tu punto de partida. A quien ya jugaba con la fórmula antigua
// (lineal) se le guarda su valor de entonces como suelo
// (`progreso.anclaStats`, lo pone puestaAlDia.js): nada baja nunca.

import { diasDeCardio } from './cardio.js'

const STAT_MAX = 99
const RITMO = { fuerza: 150, resistencia: 110, constancia: 32 }

const FUERZA_INICIAL = { ninguna: 5, algo: 12, habitual: 20 }

function resistenciaInicial(pasosDia) {
  if (pasosDia < 3000) return 5
  if (pasosDia < 6000) return 10
  if (pasosDia < 10000) return 16
  return 22
}

function constanciaInicial(diasSemana) {
  if (diasSemana <= 0) return 5
  if (diasSemana <= 2) return 10
  if (diasSemana <= 4) return 16
  return 22
}

export function statsIniciales(estado) {
  const { perfil, baseline } = estado
  // Los pasos del onboarding son la primera entrada del historial del baseline.
  const pasos0 = baseline.historial?.[0]?.pasosDia ?? baseline.pasosDia
  return {
    fuerza: FUERZA_INICIAL[perfil?.experiencia] ?? 5,
    resistencia: resistenciaInicial(pasos0),
    constancia: constanciaInicial(baseline.diasEjercicioSemana),
  }
}

// Lo que empuja cada stat. Todo son acciones; nada mira el cuerpo.
export function puntosStats(estado) {
  const c = estado.progreso.contadores
  return {
    fuerza: c.sesionesTotales / 2 + c.prsTotales,
    resistencia: c.diasPasosSobreBaseline + diasDeCardio(estado),
    constancia: c.semanasPerfectasClaves.length + (estado.progreso.rachaMejor || 0) / 7,
  }
}

// Con decimales: la barra se mueve en cada entreno aunque el número no cambie.
export function statsExactas(estado) {
  const suelos = statsIniciales(estado)
  const puntos = puntosStats(estado)
  const anclas = estado.progreso.anclaStats || {}
  const salida = {}
  for (const stat of Object.keys(RITMO)) {
    const ancla = anclas[stat]
    const suelo = ancla ? ancla.valor : suelos[stat]
    const desde = ancla ? ancla.puntos : 0
    const avance = Math.max(0, puntos[stat] - desde)
    const valor = suelo + (STAT_MAX - suelo) * (1 - Math.exp(-avance / RITMO[stat]))
    salida[stat] = Math.min(STAT_MAX, valor)
  }
  return salida
}

export function statsActuales(estado) {
  const exactas = statsExactas(estado)
  return {
    fuerza: Math.floor(exactas.fuerza),
    resistencia: Math.floor(exactas.resistencia),
    constancia: Math.floor(exactas.constancia),
  }
}

// La fórmula lineal con la que se jugó hasta diciembre de 2026. Solo sirve
// para fijar el suelo de quien ya venía de ella.
export function statsLineales(estado) {
  const s0 = statsIniciales(estado)
  const c = estado.progreso.contadores
  return {
    fuerza: Math.min(STAT_MAX, s0.fuerza + Math.floor(c.sesionesTotales / 2) + c.prsTotales),
    resistencia: Math.min(STAT_MAX, s0.resistencia + Math.floor(c.diasPasosSobreBaseline / 5)),
    constancia: Math.min(
      STAT_MAX,
      s0.constancia + c.semanasPerfectasClaves.length + Math.floor((estado.progreso.rachaMejor || 0) / 7)
    ),
  }
}
