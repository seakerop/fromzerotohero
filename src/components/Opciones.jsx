import { useEffect, useRef } from 'react'

// Elegir una entre varias. opciones: [[id, texto], …]. Si no caben pasan de
// línea; con `enFila` se quedan en una sola y se deslizan de lado.
export default function Opciones({ etiqueta, opciones, valor, onCambiar, enFila = false }) {
  const caja = useRef(null)

  // Que la elegida se vea, aunque esté al final de la fila.
  useEffect(() => {
    const activa = enFila && caja.current.querySelector('.chip-activo')
    if (!activa) return
    const fila = caja.current.getBoundingClientRect()
    const chip = activa.getBoundingClientRect()
    caja.current.scrollLeft += chip.left + chip.width / 2 - (fila.left + fila.width / 2)
  }, [enFila, valor])

  return (
    <div ref={caja} className={enFila ? 'opciones opciones-fila' : 'opciones'} role="group" aria-label={etiqueta}>
      {opciones.map(([id, texto]) => (
        <button
          key={id}
          type="button"
          className={id === valor ? 'chip chip-activo' : 'chip'}
          aria-pressed={id === valor}
          onClick={() => onCambiar(id)}
        >
          {texto}
        </button>
      ))}
    </div>
  )
}
