// Datos rotos: copias del estado con un solo dato cambiado por algo que no
// debería estar ahí (una copia tocada a mano, un fallo de una versión vieja).

// Caminos a todos los datos. De cada lista basta con el último elemento.
function caminos(valor, camino = []) {
  if (valor === null || typeof valor !== 'object') return [camino]
  const dentro = Array.isArray(valor) ? Object.entries(valor).slice(-1) : Object.entries(valor)
  return [camino, ...dentro.flatMap(([k, v]) => caminos(v, [...camino, k]))]
}

function romper(estado, camino, basura) {
  const roto = structuredClone(estado)
  const padre = camino.slice(0, -1).reduce((x, k) => x[k], roto)
  padre[camino.at(-1)] = basura
  return roto
}

// [descripción, estado roto], uno a uno.
export function* roturas(estado, basuras) {
  for (const camino of caminos(estado).slice(1)) {
    for (const basura of basuras) {
      const texto = Number.isNaN(basura) ? 'NaN' : JSON.stringify(basura) ?? 'nada'
      yield [`${camino.join('.')} = ${texto}`, romper(estado, camino, basura)]
    }
  }
}
