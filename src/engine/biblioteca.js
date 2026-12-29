// La biblioteca de ejercicios: crear los tuyos, borrarlos y buscar.

import { nombreEjercicio } from '../i18n/catalogo.js'

// El ejercicio con ese id. Si ya no existe (una copia antigua), uno mínimo
// para que la pantalla no se rompa.
export function ejercicioDe(estado, id) {
  return estado.ejercicios.find((x) => x.id === id) || { id, nombre: id, medida: 'peso_reps', personalizado: true }
}

export function sinAcentos(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

// El que ya se llama así, si lo hay: dos iguales partirían el historial.
export function ejercicioLlamado(ejercicios, nombre) {
  const buscado = sinAcentos(nombre.trim())
  return ejercicios.find((x) => [x.nombre, nombreEjercicio(x)].some((n) => sinAcentos(n) === buscado)) || null
}

function idUnico(nombre, ejercicios) {
  const base = sinAcentos(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'ejercicio'
  const usados = new Set(ejercicios.map((x) => x.id))
  if (!usados.has(base)) return base
  let n = 2
  while (usados.has(`${base}-${n}`)) n += 1
  return `${base}-${n}`
}

export function crearEjercicio(estado, { nombre, grupo, medida, equipo }) {
  const limpio = nombre.trim()
  const ejercicio = { id: idUnico(limpio, estado.ejercicios), nombre: limpio, grupo, medida, equipo, personalizado: true }
  return { estado: { ...estado, ejercicios: [...estado.ejercicios, ejercicio] }, ejercicio }
}

// Dónde se está usando un ejercicio: 'sesion' | 'rutina' | 'historial' | 'meta' | null.
// Con algo de esto no se borra, para no dejar huecos ni perder gráficas.
export function usoDeEjercicio(estado, id) {
  const lo = (x) => x.ejercicioId === id
  if (estado.sesionActiva && estado.sesionActiva.ejercicios.some(lo)) return 'sesion'
  if (estado.rutinas.some((r) => r.dias.some((d) => d.ejercicios.some(lo)))) return 'rutina'
  if (estado.sesiones.some((s) => s.ejercicios.some(lo))) return 'historial'
  if ((estado.metas || []).some(lo)) return 'meta'
  return null
}

// Los últimos ejercicios distintos que has hecho, del más reciente al menos.
export function ejerciciosRecientes(estado, cuantos = 5) {
  const ids = new Set()
  for (let i = estado.sesiones.length - 1; i >= 0 && ids.size < cuantos; i--) {
    for (const ej of estado.sesiones[i].ejercicios) if (ids.size < cuantos) ids.add(ej.ejercicioId)
  }
  return [...ids].map((id) => estado.ejercicios.find((x) => x.id === id)).filter(Boolean)
}
