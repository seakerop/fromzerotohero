// Días distintos con algún ejercicio de cardio hecho en una sesión.

export function diasDeCardio(estado) {
  const cardio = new Set(estado.ejercicios.filter((x) => x.grupo === 'cardio').map((x) => x.id))
  const dias = new Set()
  for (const s of estado.sesiones) {
    if ((s.ejercicios || []).some((ej) => cardio.has(ej.ejercicioId))) dias.add(s.fecha)
  }
  return dias.size
}
