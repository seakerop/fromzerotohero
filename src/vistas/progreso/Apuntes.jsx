import { useState } from 'react'
import { IconoQuitar } from '../../components/Iconos.jsx'
import Modal from '../../components/Modal.jsx'
import { formatearFechaConDia } from '../../engine/fechas.js'
import { t } from '../../i18n/idioma.js'

const DE_ENTRADA = 30

// Todos los registros de algo, del último al primero, para quitar los que
// estén mal. registros: [{ fecha, texto }].
export default function Apuntes({ titulo, registros, alQuitar, onCerrar }) {
  const [cuantos, setCuantos] = useState(DE_ENTRADA)
  const ultimos = [...registros].reverse()
  return (
    <Modal titulo={titulo} abierto onCerrar={onCerrar}>
      <ul className="apuntes">
        {ultimos.slice(0, cuantos).map(({ fecha, texto }) => (
          <li key={fecha}>
            <span className="texto-suave">{formatearFechaConDia(fecha)}</span>
            <span>{texto}</span>
            <button type="button" className="rut-info" onClick={() => alQuitar(fecha)} aria-label={t(`Quitar ${formatearFechaConDia(fecha)}`, `Remove ${formatearFechaConDia(fecha)}`)}>
              <IconoQuitar tam={19} />
            </button>
          </li>
        ))}
      </ul>
      {ultimos.length > cuantos && (
        <button type="button" className="btn rut-boton-ancho" onClick={() => setCuantos(cuantos + DE_ENTRADA)}>
          {t('Ver más', 'See more')}
        </button>
      )}
    </Modal>
  )
}
