import { useState } from 'react'
import { IconoEntreno, IconoHecho, IconoPeso, IconoQuitar } from '../../components/Iconos.jsx'
import MiniEjercicio from '../../components/MiniEjercicio.jsx'
import Vacio from '../../components/Vacio.jsx'
import { formatearFecha } from '../../engine/fechas.js'
import { estadoDeMeta, fmtDeMeta, nombreDeMeta, nombreHorizonte } from '../../engine/metas.js'
import { t } from '../../i18n/idioma.js'
import NuevaMeta from './NuevaMeta.jsx'

function Imagen({ meta }) {
  if (meta.tipo === 'marca') return <MiniEjercicio id={meta.ejercicioId} />
  const Icono = meta.tipo === 'peso' ? IconoPeso : IconoEntreno
  return <span className="mini-ej meta-icono" aria-hidden="true"><Icono tam={24} /></span>
}

function Meta({ estado, meta, alQuitar }) {
  const { actual, pct } = estadoDeMeta(estado, meta)
  const nombre = nombreDeMeta(estado, meta)
  return (
    <section className="panel meta">
      <div className="meta-cab">
        <Imagen meta={meta} />
        <div>
          <h3>{nombre}</h3>
          <span className="texto-suave">{meta.cumplidaEl ? t(`Cumplida el ${formatearFecha(meta.cumplidaEl)}`, `Reached on ${formatearFecha(meta.cumplidaEl)}`) : nombreHorizonte(meta.horizonte)}</span>
        </div>
        {meta.cumplidaEl
          ? <span className="meta-hecha"><IconoHecho tam={24} /></span>
          : (
            <button type="button" className="rut-info" onClick={alQuitar} aria-label={t(`Quitar la meta ${nombre}`, `Remove the goal ${nombre}`)}>
              <IconoQuitar tam={20} />
            </button>
          )}
      </div>
      {!meta.cumplidaEl && (
        <>
          <div className="meta-barra" role="img" aria-label={`${pct}%`}><span style={{ width: `${pct}%` }} /></div>
          <div className="texto-suave meta-pie">
            {actual === null ? (
              <span>
                {meta.tipo === 'peso'
                  ? t('Se mide sola en cuanto apuntes tu peso', 'It measures itself as soon as you log your weight')
                  : t('Se mide sola en cuanto lo hagas en un entreno', 'It measures itself as soon as you do it in a workout')}
              </span>
            ) : (
              <>
                <span>{t('Ahora', 'Now')}: {fmtDeMeta(estado, meta, actual)}</span>
                <span>{t(`a ${fmtDeMeta(estado, meta, Math.abs(meta.objetivo - actual))}`, `${fmtDeMeta(estado, meta, Math.abs(meta.objetivo - actual))} to go`)}</span>
              </>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export default function Metas({ estado, actualizarEstado, avisar }) {
  const [creando, setCreando] = useState(false)
  const metas = estado.metas || []
  const activas = metas
    .filter((m) => !m.cumplidaEl)
    .sort((a, b) => estadoDeMeta(estado, b).pct - estadoDeMeta(estado, a).pct)
  const cumplidas = metas.filter((m) => m.cumplidaEl).reverse()

  function crear(meta) {
    actualizarEstado((e) => ({ ...e, metas: [...(e.metas || []), meta] }))
    setCreando(false)
    avisar(t('Meta en marcha', 'Goal under way'))
  }

  function quitar(meta) {
    actualizarEstado((e) => ({ ...e, metas: e.metas.filter((m) => m.id !== meta.id) }))
    const nombre = nombreDeMeta(estado, meta)
    avisar(t(`Meta quitada · ${nombre}`, `Goal removed · ${nombre}`), 'info', {
      texto: t('Deshacer', 'Undo'),
      alPulsar: () => actualizarEstado((e) => ({ ...e, metas: [...e.metas, meta] })),
    })
  }

  return (
    <>
      {metas.length === 0 ? (
        <Vacio titulo={t('Ponte algo que perseguir', 'Set something to chase')} accion={{ texto: t('Nueva meta', 'New goal'), alPulsar: () => setCreando(true) }}>
          {t(
            'Una marca en un ejercicio, un número de entrenos o tu peso. Se mide sola con lo que ya apuntas y no caduca.',
            'A mark on an exercise, a number of workouts or your weight. It measures itself with what you already log, and it never expires.'
          )}
        </Vacio>
      ) : (
        <button type="button" className="btn rut-boton-ancho meta-nueva" onClick={() => setCreando(true)}>＋ {t('Nueva meta', 'New goal')}</button>
      )}
      {activas.map((m) => <Meta key={m.id} estado={estado} meta={m} alQuitar={() => quitar(m)} />)}
      {cumplidas.length > 0 && (
        <>
          <h2 className="titulo-seccion">{t('Cumplidas', 'Reached')}</h2>
          {cumplidas.map((m) => <Meta key={m.id} estado={estado} meta={m} />)}
        </>
      )}
      {creando && <NuevaMeta estado={estado} alCrear={crear} onCerrar={() => setCreando(false)} />}
    </>
  )
}
