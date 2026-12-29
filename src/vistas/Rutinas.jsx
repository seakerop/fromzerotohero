import { useState } from 'react'
import { IconoFlecha, IconoGuia, IconoRutinas } from '../components/Iconos.jsx'
import { TiraMinis } from '../components/MiniEjercicio.jsx'
import { useAtras } from '../atras.js'
import { rutinaDePlantilla, rutinaVacia } from '../engine/rutinas.js'
import { t } from '../i18n/idioma.js'
import Biblioteca from './rutinas/Biblioteca.jsx'
import EditorDia from './rutinas/EditorDia.jsx'
import EditorRutina from './rutinas/EditorRutina.jsx'
import Recomendadas from './rutinas/Recomendadas.jsx'

function TarjetaRutina({ rutina, alPulsar }) {
  return (
    <button type="button" className="panel rut-tarjeta" onClick={alPulsar}>
      <span className="rut-tarjeta-cab">
        <strong className="rut-tarjeta-nombre">{rutina.nombre || t('Sin nombre', 'Unnamed')}</strong>
        <IconoFlecha tam={20} />
      </span>
      {rutina.dias.map((dia) => (
        <span key={dia.id} className="rut-tarjeta-dia">
          <span className="texto-suave">{dia.nombre || t('Día', 'Day')}</span>
          {dia.ejercicios.length > 0
            ? <TiraMinis ejercicios={dia.ejercicios} />
            : <span className="texto-suave">{t('sin ejercicios todavía', 'no exercises yet')}</span>}
        </span>
      ))}
      {rutina.dias.length === 0 && <span className="texto-suave">{t('Sin días todavía', 'No days yet')}</span>}
    </button>
  )
}

// `extra.ver: 'plantillas'` abre directamente las recomendadas.
export default function Rutinas({ estado, actualizarEstado, irA, extra, avisar }) {
  const [ver, setVer] = useState((extra && extra.ver) || 'lista') // 'lista' | 'plantillas' | 'biblioteca'
  const [rutinaId, setRutinaId] = useState(null)
  const [diaId, setDiaId] = useState(null)

  const rutina = estado.rutinas.find((r) => r.id === rutinaId) || null
  const dia = rutina ? rutina.dias.find((d) => d.id === diaId) || null : null

  function cambiar(accion) {
    accion()
    window.scrollTo(0, 0)
  }
  const aLaLista = () => cambiar(() => { setVer('lista'); setRutinaId(null); setDiaId(null) })
  const aLaRutina = () => cambiar(() => setDiaId(null))
  useAtras(ver !== 'lista' || Boolean(rutina), dia ? aLaRutina : aLaLista)

  function anadir(nueva) {
    actualizarEstado((e) => ({ ...e, rutinas: [...e.rutinas, nueva] }))
    cambiar(() => { setVer('lista'); setRutinaId(nueva.id) })
  }

  const comunes = { estado, actualizarEstado, avisar }

  if (ver === 'plantillas') {
    return (
      <Recomendadas
        estado={estado}
        alVolver={aLaLista}
        alUsar={(plantilla) => {
          const nueva = rutinaDePlantilla(plantilla)
          anadir(nueva)
          avisar(t(`«${nueva.nombre}» es tuya: cámbiale lo que quieras`, `“${nueva.nombre}” is yours: change anything you like`))
        }}
      />
    )
  }
  if (ver === 'biblioteca') return <Biblioteca {...comunes} alVolver={aLaLista} />
  if (dia) return <EditorDia key={dia.id} {...comunes} rutina={rutina} dia={dia} alVolver={aLaRutina} />
  if (rutina) {
    return (
      <EditorRutina
        key={rutina.id}
        {...comunes}
        rutina={rutina}
        alVolver={aLaLista}
        alAbrirDia={(id) => cambiar(() => setDiaId(id))}
        alEntrenar={() => irA('entreno')}
      />
    )
  }

  return (
    <div className="vista">
      <h1 className="vista-titulo">{t('Rutinas', 'Routines')}</h1>
      <p className="texto-suave vista-intro">
        {t('Tus planes de batalla. Aquí los preparas y Entreno hace el resto.', 'Your battle plans. Shape them here and Workout does the rest.')}
      </p>

      {estado.rutinas.map((r) => <TarjetaRutina key={r.id} rutina={r} alPulsar={() => cambiar(() => setRutinaId(r.id))} />)}

      {estado.rutinas.length === 0 && (
        <section className="panel vacio">
          <p>{t('Aún no tienes rutinas.', 'You have no routines yet.')}</p>
          <p className="texto-suave">
            {t(
              '¿Primera vez? Las recomendadas te dan un plan probado en un toque. Si ya sabes lo que quieres, forja la tuya.',
              'First time? The recommended ones hand you a proven plan in one tap. If you already know what you want, forge your own.'
            )}
          </p>
        </section>
      )}

      <button
        type="button"
        className={estado.rutinas.length === 0 ? 'btn btn-primario rut-boton-ancho' : 'btn rut-boton-ancho'}
        onClick={() => cambiar(() => setVer('plantillas'))}
      >
        <IconoGuia tam={20} /> {t('Rutinas recomendadas', 'Recommended routines')}
      </button>
      <button
        type="button"
        className="btn rut-boton-ancho"
        onClick={() => anadir(rutinaVacia(`${t('Rutina', 'Routine')} ${estado.rutinas.length + 1}`))}
      >
        ＋ {t('Rutina desde cero', 'Routine from scratch')}
      </button>

      <h2 className="titulo-seccion">{t('Biblioteca', 'Library')}</h2>
      <button type="button" className="dia-fila" onClick={() => cambiar(() => setVer('biblioteca'))}>
        <IconoRutinas tam={24} />
        <span className="dia-fila-texto">
          <span className="dia-nombre">{t('Todos los ejercicios', 'All exercises')}</span>
          <span className="texto-suave dia-meta">
            {t(`${estado.ejercicios.length} con su técnica y tus estadísticas`, `${estado.ejercicios.length} with technique and your stats`)}
          </span>
        </span>
        <IconoFlecha tam={20} />
      </button>
    </div>
  )
}
