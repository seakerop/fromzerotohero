import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import Opciones from '../../components/Opciones.jsx'
import { fmtSegundos } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'
import { sistema } from '../../pwa.js'

const HABITUALES = [30, 45, 60, 75, 90, 105, 120, 150, 180, 240, 300]

export function textoDescanso(seg) {
  return seg > 0 ? fmtSegundos(seg) : t('Sin cuenta atrás', 'No countdown')
}

export default function Descanso({ estado, actualizarEstado, onCerrar }) {
  const { descansoSeg } = estado.ajustes
  // El que traías sale siempre, aunque no sea de los habituales: así, si
  // pruebas otro, puedes volver a él.
  const [deAntes] = useState(descansoSeg)
  const tiempos = [...new Set([...HABITUALES, deAntes])].sort((a, b) => a - b).filter((s) => s > 0)
  return (
    <Modal titulo={t('Descanso entre series', 'Rest between sets')} abierto onCerrar={onCerrar}>
      <Opciones
        etiqueta={t('Descanso entre series', 'Rest between sets')}
        opciones={[...tiempos, 0].map((s) => [s, textoDescanso(s)])}
        valor={descansoSeg}
        onCambiar={(seg) => actualizarEstado((e) => ({ ...e, ajustes: { ...e.ajustes, descansoSeg: seg } }))}
      />
      <p className="texto-suave nota">
        {t(
          'La cuenta atrás empieza sola al marcar una serie. Entre 1 y 2 minutos va bien para casi todo; en los ejercicios más pesados, 2 o 3.',
          'The countdown starts by itself when you tick a set. Between 1 and 2 minutes suits almost everything; on the heaviest exercises, 2 or 3.'
        )}
      </p>
      {sistema() === 'ios' && (
        <p className="texto-suave nota">
          {t(
            'Al acabar suena un aviso y tu música sigue. Con el iPhone en silencio no se oye.',
            'A sound plays when it ends and your music keeps going. With the iPhone on silent you will not hear it.'
          )}
        </p>
      )}
    </Modal>
  )
}
