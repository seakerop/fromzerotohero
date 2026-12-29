import { useEffect, useRef, useState } from 'react'
import { leerNumero } from '../engine/medidas.js'
import { idioma, localeNum, t } from '../i18n/idioma.js'

const ESPERA_MS = 400
const CADA_MS = 90

// − valor +. Un toque suma un paso y mantener pulsado repite. El paso se da al
// soltar y no al tocar: si no, arrastrar la página con el dedo encima de un
// botón cambiaba el peso. Tocando el número se escribe directamente.
export default function Stepper({ valor, paso = 1, min = 0, max = Infinity, unidad = '', etiqueta = '', onCambiar, grande = false }) {
  // Mientras se mantiene pulsado se repinta varias veces: siempre lo último.
  const valorRef = useRef(valor)
  valorRef.current = valor
  const cambiarRef = useRef(onCambiar)
  cambiarRef.current = onCambiar
  const relojes = useRef({ espera: null, repetir: null })
  const repitiendo = useRef(false)
  const [borrador, setBorrador] = useState(null) // null = no se está escribiendo

  function poner(n) {
    const nuevo = Math.min(max, Math.max(min, Number(n.toFixed(2))))
    if (nuevo === valorRef.current) return false
    cambiarRef.current(nuevo)
    return true
  }

  function soltar() {
    clearTimeout(relojes.current.espera)
    clearInterval(relojes.current.repetir)
  }

  function pulsar(direccion) {
    soltar()
    repitiendo.current = false
    relojes.current.espera = setTimeout(() => {
      repitiendo.current = true
      relojes.current.repetir = setInterval(() => {
        // En el tope el botón se apaga y iOS ya no avisa de que has soltado.
        if (!poner(valorRef.current + direccion * paso)) soltar()
      }, CADA_MS)
    }, ESPERA_MS)
  }

  useEffect(() => soltar, [])

  function confirmar() {
    if (borrador === null) return
    const n = leerNumero(borrador, { entero: unidad !== 'kg' })
    if (Number.isFinite(n)) poner(n)
    setBorrador(null)
  }

  const texto = Number(valor).toLocaleString(localeNum(), { maximumFractionDigits: 2 })
  const conUnidad = unidad ? ` ${unidad}` : ''
  const nombre = etiqueta || t('Valor', 'Value')

  const boton = (direccion) => ({
    type: 'button',
    className: 'stepper-btn',
    disabled: direccion < 0 ? valor <= min : valor >= max,
    onPointerDown: () => pulsar(direccion),
    onPointerUp: soltar,
    onPointerLeave: soltar,
    onPointerCancel: soltar,
    onContextMenu: (e) => e.preventDefault(),
    onClick: () => {
      if (!repitiendo.current) poner(valorRef.current + direccion * paso)
      repitiendo.current = false
    },
    'aria-label': `${nombre}: ${direccion < 0 ? t('restar', 'subtract') : t('sumar', 'add')} ${paso}${conUnidad}`,
  })

  return (
    <div className={grande ? 'stepper stepper-grande' : 'stepper'} role="group" aria-label={nombre}>
      <button {...boton(-1)}>−</button>
      {borrador === null ? (
        <button
          type="button"
          className="stepper-valor stepper-valor-toca"
          onClick={() => setBorrador(idioma() === 'en' ? String(valor) : String(valor).replace('.', ','))}
          aria-label={`${nombre}: ${texto}${conUnidad}. ${t('Tocar para escribir', 'Tap to type')}`}
        >
          {texto}
          {unidad ? <span className="stepper-unidad">{unidad}</span> : null}
        </button>
      ) : (
        <input
          className="stepper-valor stepper-entrada"
          type="text"
          inputMode="decimal"
          autoFocus
          value={borrador}
          onChange={(e) => setBorrador(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={confirmar}
          onKeyDown={(e) => {
            if (e.key === 'Enter') confirmar()
            if (e.key === 'Escape') {
              e.preventDefault() // que no cierre también el modal de debajo
              setBorrador(null)
            }
          }}
          aria-label={`${nombre}${conUnidad}`}
        />
      )}
      <button {...boton(1)}>+</button>
    </div>
  )
}
