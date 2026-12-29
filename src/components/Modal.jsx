import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { NIVEL, useAtras } from '../atras.js'
import { t } from '../i18n/idioma.js'

const ENFOCABLES = 'button:not(:disabled), input:not(:disabled), select, textarea, a[href], [tabindex="0"]'

// Con dos modales, uno encima de otro, la página sigue quieta hasta que se
// cierra el último.
let abiertos = 0
function bloquearFondo() {
  abiertos += 1
  document.body.style.overflow = 'hidden'
  return () => {
    abiertos -= 1
    if (abiertos === 0) document.body.style.overflow = ''
  }
}

function retenerFoco(e, caja) {
  if (e.key !== 'Tab') return
  const lista = [...caja.querySelectorAll(ENFOCABLES)].filter((x) => x.offsetParent !== null)
  if (lista.length === 0) return
  const [primero] = lista
  const ultimo = lista[lista.length - 1]
  if (e.shiftKey && (document.activeElement === primero || document.activeElement === caja)) {
    e.preventDefault()
    ultimo.focus()
  } else if (!e.shiftKey && document.activeElement === ultimo) {
    e.preventDefault()
    primero.focus()
  }
}

const ESCRIBIENDO = 'input[type=text], input[type=search], textarea'

// `conservar`: hay algo a medio rellenar y tocar fuera no lo cierra. Para eso
// están la ✕ y «atrás».
export default function Modal({ titulo, abierto, onCerrar, children, pie = null, conservar = false }) {
  const cajaRef = useRef(null)
  const cierra = useRef(false)
  const idTitulo = useId()
  useAtras(abierto, onCerrar, NIVEL.modal)

  useEffect(() => {
    if (!abierto) return undefined
    const antes = document.activeElement
    const caja = cajaRef.current
    // A la caja y no al primer campo: en el móvil abriría el teclado.
    if (!caja.contains(antes)) caja.focus({ preventScroll: true })
    const soltarFondo = bloquearFondo()
    return () => {
      soltarFondo()
      if (antes && antes.isConnected) antes.focus({ preventScroll: true })
    }
  }, [abierto])

  if (!abierto) return null

  // Con el teclado abierto, tocar fuera es para esconderlo. Y seleccionar texto
  // y soltar el ratón fuera de la caja no es tocar fuera.
  function alApoyar(e) {
    const foco = document.activeElement
    const escribiendo = cajaRef.current.contains(foco) && foco.matches(ESCRIBIENDO)
    const fuera = e.target === e.currentTarget
    if (fuera && escribiendo) foco.blur()
    cierra.current = fuera && !escribiendo && !conservar
  }

  // Fuera de la vista (portal) para que ninguna animación ni recorte de la
  // pantalla de debajo le afecte.
  return createPortal(
    <div
      className="modal-fondo"
      onPointerDown={alApoyar}
      onClick={(e) => {
        e.stopPropagation()
        if (cierra.current && e.target === e.currentTarget) onCerrar()
      }}
    >
      <div
        ref={cajaRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        onKeyDown={(e) => retenerFoco(e, e.currentTarget)}
      >
        <div className="modal-cabecera">
          <h2 className="modal-titulo" id={idTitulo}>{titulo}</h2>
          <button type="button" className="modal-cerrar" onClick={onCerrar} aria-label={t('Cerrar', 'Close')}>
            ✕
          </button>
        </div>
        <div className="modal-cuerpo">{children}</div>
        {pie && <div className="modal-pie">{pie}</div>}
      </div>
    </div>,
    document.body
  )
}
