// Crear y editar rutinas. Las que editan reciben el estado y devuelven otro.
// Las sesiones ya guardadas no dependen de nada de esto.

import { nombreDiaPlantilla, plantillaTexto } from '../i18n/catalogo.js'

function nuevoId(prefijo) {
  return `${prefijo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function rutinaVacia(nombre) {
  return { id: nuevoId('rut'), nombre, dias: [] }
}

export function diaVacio(nombre) {
  return { id: nuevoId('dia'), nombre, ejercicios: [] }
}

// Copia de una recomendada. Nace con los nombres en el idioma del momento:
// desde aquí son tuyos y ya no se traducen.
export function rutinaDePlantilla(plantilla) {
  return {
    id: nuevoId('rut'),
    nombre: plantillaTexto(plantilla).nombre,
    dias: plantilla.dias.map((dia, i) => ({
      ...diaVacio(nombreDiaPlantilla(plantilla, i)),
      ejercicios: dia.ejercicios.map(({ ejercicioId, seriesObjetivo, repsObjetivo }) => ({
        ejercicioId, seriesObjetivo, repsObjetivo, pesoObjetivoKg: null,
      })),
    })),
  }
}

export function editarRutina(estado, rutinaId, fn) {
  return { ...estado, rutinas: estado.rutinas.map((r) => (r.id === rutinaId ? fn(r) : r)) }
}

export function editarDia(estado, rutinaId, diaId, fn) {
  return editarRutina(estado, rutinaId, (r) => ({ ...r, dias: r.dias.map((d) => (d.id === diaId ? fn(d) : d)) }))
}

export function mover(lista, i, dir) {
  const j = i + dir
  if (j < 0 || j >= lista.length) return lista
  const nueva = [...lista]
  ;[nueva[i], nueva[j]] = [nueva[j], nueva[i]]
  return nueva
}

// Para deshacer un «quitar»: vuelve a su sitio. Si entretanto lo has añadido
// otra vez, manda el que quitaste, que es el que llevaba tus datos.
export function reponer(lista, i, cosa, clave = 'id') {
  const resto = lista.filter((x) => x[clave] !== cosa[clave])
  return [...resto.slice(0, i), cosa, ...resto.slice(i)]
}
