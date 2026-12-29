import { useState } from 'react'
import ModalGesta from '../../components/ModalGesta.jsx'
import TarjetaAviso from '../../components/TarjetaAviso.jsx'
import { useCopia } from '../../components/useCopia.js'
import { claveDia, claveSemana, diaISO, diasEntre } from '../../engine/fechas.js'
import { tocaCopia } from '../../engine/recordatorios.js'
import { ponerVersionNueva, usePwa } from '../../pwa.js'
import { t } from '../../i18n/idioma.js'

function AvisoCopia({ estado, actualizarEstado, avisar }) {
  const copia = useCopia({ estado, actualizarEstado, avisar })
  const { ultimaCopia } = estado.ajustes
  const hoy = claveDia()
  return (
    <TarjetaAviso
      icono="🗝️"
      acciones={[
        { texto: copia.texto(t('Guardar copia', 'Save backup')), alPulsar: copia.guardar },
        {
          texto: t('Ahora no', 'Not now'),
          alPulsar: () => actualizarEstado((e) => ({ ...e, ajustes: { ...e.ajustes, copiaPospuesta: hoy } })),
        },
      ]}
    >
      {ultimaCopia
        ? t(
            `Hace ${diasEntre(ultimaCopia, hoy)} días de tu última copia. Tu historia vive solo en este dispositivo.`,
            `It has been ${diasEntre(ultimaCopia, hoy)} days since your last backup. Your story lives only on this device.`
          )
        : t(
            'Tu historia vive solo en este dispositivo. Guarda una copia por si lo cambias o lo pierdes.',
            'Your story lives only on this device. Save a backup in case you change or lose it.'
          )}
    </TarjetaAviso>
  )
}

// Como mucho uno, el más útil: versión nueva, copia o domingo de pacto.
export default function Avisos({ estado, actualizarEstado, avisar }) {
  const { versionNueva } = usePwa()
  const [gesta, setGesta] = useState(false)
  const hoy = claveDia()
  const { pacto } = estado
  const domingoDePacto = pacto && pacto.nombre && diaISO(hoy) === 7 && pacto.ultimoAvisoSemana !== claveSemana(hoy)

  let aviso = null
  if (versionNueva) {
    aviso = (
      <TarjetaAviso icono="✨" acciones={[{ texto: t('Actualizar', 'Update'), alPulsar: ponerVersionNueva }]}>
        {t('Hay una versión nueva de la app. Tarda un segundo y no toca tus datos.', 'There is a new version of the app. It takes a second and leaves your data alone.')}
      </TarjetaAviso>
    )
  } else if (domingoDePacto) {
    aviso = (
      <TarjetaAviso
        icono="🤝"
        acciones={[{
          texto: t('Compartir mi semana', 'Share my week'),
          alPulsar: () => {
            setGesta(true)
            actualizarEstado((e) => ({ ...e, pacto: { ...e.pacto, ultimoAvisoSemana: claveSemana(hoy) } }))
          },
        }]}
      >
        {t(`Domingo de pacto: cuéntale tu semana a ${pacto.nombre}.`, `Pact Sunday: tell ${pacto.nombre} about your week.`)}
      </TarjetaAviso>
    )
  } else if (tocaCopia(estado, hoy)) {
    aviso = <AvisoCopia estado={estado} actualizarEstado={actualizarEstado} avisar={avisar} />
  }

  return (
    <>
      {aviso}
      {gesta && <ModalGesta estado={estado} avisar={avisar} onCerrar={() => setGesta(false)} />}
    </>
  )
}
