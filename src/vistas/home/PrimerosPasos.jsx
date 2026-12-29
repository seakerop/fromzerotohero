import { useState } from 'react'
import Guia from '../../components/Guia.jsx'
import { IconoFlecha, IconoHecho } from '../../components/Iconos.jsx'
import Instalar from '../../components/Instalar.jsx'
import { proximoDia } from '../../engine/sesion.js'
import { usePwa } from '../../pwa.js'
import { t } from '../../i18n/idioma.js'

// Qué hacer los primeros días. Se va sola al completarla o al ocultarla.
export function hayPrimerosPasos(estado) {
  return !estado.ajustes.primerosPasosOcultos && estado.sesiones.length < 3
}

export default function PrimerosPasos({ estado, actualizarEstado, irA }) {
  const [modal, setModal] = useState(null)
  const { instalada } = usePwa()
  const ajustar = (cambio) => actualizarEstado((e) => ({ ...e, ajustes: { ...e.ajustes, ...cambio } }))

  const pasos = [
    {
      texto: t('Mira cómo funciona (un minuto)', 'See how it works (one minute)'),
      hecho: Boolean(estado.ajustes.guiaVista),
      alPulsar: () => { ajustar({ guiaVista: true }); setModal('guia') },
    },
    {
      texto: t('Elige una rutina', 'Pick a routine'),
      hecho: proximoDia(estado) !== null,
      alPulsar: () => irA('rutinas', { ver: 'plantillas' }),
    },
    {
      texto: t('Instala la app en tu móvil', 'Install the app on your phone'),
      hecho: instalada,
      alPulsar: () => setModal('instalar'),
    },
    {
      texto: t('Haz tu primer entreno', 'Do your first workout'),
      hecho: estado.sesiones.length > 0,
      alPulsar: () => irA('entreno'),
    },
  ]
  if (pasos.every((p) => p.hecho) && !modal) return null

  return (
    <>
      <div className="primeros-cab">
        <h2 className="titulo-seccion">{t('Primeros pasos', 'First steps')}</h2>
        <button type="button" className="texto-suave" onClick={() => ajustar({ primerosPasosOcultos: true })}>
          {t('Ocultar', 'Hide')}
        </button>
      </div>
      <section className="panel primeros">
        {pasos.map(({ texto, hecho, alPulsar }) => (
          <button key={texto} type="button" className={hecho ? 'primeros-paso primeros-hecho' : 'primeros-paso'} onClick={alPulsar}>
            <span className="primeros-marca">{hecho && <IconoHecho tam={16} />}</span>
            <span>{texto}</span>
            <IconoFlecha tam={18} />
          </button>
        ))}
      </section>
      {modal === 'guia' && <Guia onCerrar={() => setModal(null)} />}
      {modal === 'instalar' && <Instalar onCerrar={() => setModal(null)} />}
    </>
  )
}
