// El gesto de «atrás» (botón de Android, deslizar en iOS) y la tecla Escape
// cierran lo último que se abrió en vez de sacarte de la app.
//
// Quien se abre se apunta en una pila. Mientras haya algo apuntado hay una
// entrada de más en el historial: es la que consume el gesto.

import { useEffect, useRef } from 'react'

export const NIVEL = { vista: 0, subvista: 1, modal: 2 }

const MARCA = 'fzth-atras'

// Con el historial y el reloj inyectados para poder probarlo sin navegador.
export function crearPila({ historial, luego }) {
  const pila = []
  let entrada = Boolean(historial.state && historial.state[MARCA])
  let esperando = false // hemos pedido volver nosotros: ese popstate no cuenta
  let programado = false

  function cuadrar() {
    programado = false
    if (esperando) return
    if (pila.length > 0 && !entrada) {
      entrada = true
      historial.pushState({ [MARCA]: true }, '')
    } else if (pila.length === 0 && entrada) {
      entrada = false
      esperando = true
      historial.back()
    }
  }

  // Al terminar la tarea en curso: cerrar un modal y abrir otro en el mismo
  // gesto no debe tocar el historial.
  function programar() {
    if (programado) return
    programado = true
    luego(cuadrar)
  }

  function cerrarUltimo(nivelMinimo) {
    const ultimo = pila[pila.length - 1]
    if (!ultimo || ultimo.nivel < nivelMinimo) return false
    ultimo.cerrar()
    return true
  }

  return {
    programar,

    apuntar(cerrar, nivel) {
      const yo = { cerrar, nivel }
      const i = pila.findIndex((x) => x.nivel > nivel)
      pila.splice(i === -1 ? pila.length : i, 0, yo)
      programar()
      return () => {
        pila.splice(pila.indexOf(yo), 1)
        programar()
      }
    },

    alVolver(evento) {
      if (esperando) {
        esperando = false
      } else if (evento.state && evento.state[MARCA]) {
        entrada = true // «adelante»: se recupera la entrada, sin abrir nada
      } else {
        entrada = false
        cerrarUltimo(NIVEL.vista)
      }
      programar()
    },

    alEscape: () => cerrarUltimo(NIVEL.modal),
  }
}

let laPila = null

function pilaDelNavegador() {
  if (laPila) return laPila
  // Volver no debe mover el scroll: no se ha cambiado de página.
  window.history.scrollRestoration = 'manual'
  laPila = crearPila({ historial: window.history, luego: (fn) => setTimeout(fn, 0) })
  window.addEventListener('popstate', laPila.alVolver)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) laPila.alEscape()
  })
  laPila.programar() // tras recargar puede quedar una entrada nuestra sin dueño
  return laPila
}

// Mientras `activo`, «atrás» llama a `alVolver`.
export function useAtras(activo, alVolver, nivel = NIVEL.subvista) {
  const ref = useRef(alVolver)
  ref.current = alVolver
  useEffect(() => {
    const pila = pilaDelNavegador()
    if (!activo) return undefined
    return pila.apuntar(() => ref.current(), nivel)
  }, [activo, nivel])
}
