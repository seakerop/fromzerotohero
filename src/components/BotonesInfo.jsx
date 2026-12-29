import { useState } from 'react'
import EstadisticasEjercicio from './EstadisticasEjercicio.jsx'
import FichaEjercicio from './FichaEjercicio.jsx'
import { IconoInfo, IconoProgreso } from './Iconos.jsx'
import { nombreEjercicio } from '../i18n/catalogo.js'
import { t } from '../i18n/idioma.js'

// Los dos botones que acompañan a un ejercicio allá donde salga: cómo se hace
// y cómo te va con él.
export default function BotonesInfo({ estado, ejercicio }) {
  const [abierto, setAbierto] = useState(null)
  const nombre = nombreEjercicio(ejercicio)
  const cerrar = () => setAbierto(null)
  return (
    <>
      <button
        type="button"
        className="rut-info"
        aria-label={t(`Cómo se hace: ${nombre}`, `How to do it: ${nombre}`)}
        onClick={() => setAbierto('ficha')}
      >
        <IconoInfo tam={20} />
      </button>
      <button
        type="button"
        className="rut-info"
        aria-label={t(`Mis estadísticas: ${nombre}`, `My stats: ${nombre}`)}
        onClick={() => setAbierto('stats')}
      >
        <IconoProgreso tam={20} />
      </button>
      {abierto === 'ficha' && <FichaEjercicio ejercicio={ejercicio} onCerrar={cerrar} />}
      {abierto === 'stats' && <EstadisticasEjercicio estado={estado} ejercicio={ejercicio} onCerrar={cerrar} />}
    </>
  )
}
