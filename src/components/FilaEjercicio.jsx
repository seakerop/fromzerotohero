import BotonesInfo from './BotonesInfo.jsx'
import MiniEjercicio from './MiniEjercicio.jsx'
import { nombreEjercicio } from '../i18n/catalogo.js'

// Un ejercicio en una lista: dibujo, nombre, un dato y los dos botones de
// siempre. Con `alPulsar` la fila entera se puede tocar.
export default function FilaEjercicio({ estado, ejercicio, detalle, alPulsar, abierta, children }) {
  const Cuerpo = alPulsar ? 'button' : 'div'
  const pulsable = alPulsar ? { type: 'button', onClick: alPulsar, 'aria-expanded': abierta } : {}
  return (
    <div className="filaej">
      <Cuerpo className="filaej-cuerpo" {...pulsable}>
        <MiniEjercicio id={ejercicio.id} />
        <span className="filaej-texto">
          <span className="filaej-nombre">{nombreEjercicio(ejercicio)}{ejercicio.personalizado ? ' ✦' : ''}</span>
          <span className="texto-suave filaej-detalle">{detalle}</span>
        </span>
      </Cuerpo>
      <BotonesInfo estado={estado} ejercicio={ejercicio} />
      {children}
    </div>
  )
}
