import { useState } from 'react'
import { IconoCompartir, IconoEntreno, IconoFlecha, IconoPasos, IconoRacha } from '../components/Iconos.jsx'
import ModalGesta from '../components/ModalGesta.jsx'
import StatBarra from '../components/StatBarra.jsx'
import TarjetaAviso from '../components/TarjetaAviso.jsx'
import { logroPorId } from '../data/logros.js'
import { formatearFecha } from '../engine/fechas.js'
import { fmtDeMeta, metaMasCercana, nombreDeMeta } from '../engine/metas.js'
import { statsExactas } from '../engine/motor.js'
import { finOlvidado } from '../engine/sesion.js'
import { descLogro, nombreLogro } from '../i18n/catalogo.js'
import { t } from '../i18n/idioma.js'
import Avisos from './home/Avisos.jsx'
import Cabecera from './home/Cabecera.jsx'
import HoyToca from './home/HoyToca.jsx'
import PrimerosPasos, { hayPrimerosPasos } from './home/PrimerosPasos.jsx'
import Registro from './home/Registro.jsx'
import Semana from './home/Semana.jsx'
import Suplementos from './home/Suplementos.jsx'

function SesionEnCurso({ sesion, irA }) {
  const olvidada = finOlvidado(sesion, Date.now())
  return (
    <section className="home-sesion">
      <span className="home-sesion-punto" aria-hidden="true" />
      <div>
        <strong>{olvidada ? t('Entreno sin cerrar', 'Workout left open') : t('Entreno en curso', 'Workout in progress')}</strong>
        <div className="texto-suave">{sesion.nombreDia}</div>
      </div>
      <button type="button" className="btn btn-primario" onClick={() => irA('entreno')}>{olvidada ? t('Abrir', 'Open') : t('Continuar', 'Continue')}</button>
    </section>
  )
}

// La meta a la que menos le falta. Sin cuenta atrás.
function MetaCercana({ estado, irA }) {
  const cercana = metaMasCercana(estado)
  if (!cercana) return null
  const { meta, st } = cercana
  const falta = st.actual !== null && fmtDeMeta(estado, meta, Math.abs(meta.objetivo - st.actual))
  return (
    <button type="button" className="home-meta" onClick={() => irA('progreso', { ver: 'metas' })}>
      <span className="home-meta-cab">
        <span>{nombreDeMeta(estado, meta)}</span>
        <IconoFlecha tam={18} />
      </span>
      <span className="meta-barra"><span style={{ width: `${st.pct}%` }} /></span>
      <span className="texto-suave">
        {falta ? t(`A ${falta}`, `${falta} to go`) : t('En marcha', 'Under way')}
      </span>
    </button>
  )
}

function Atributos({ estado }) {
  const { fuerza, resistencia, constancia } = statsExactas(estado)
  return (
    <>
      <h2 className="titulo-seccion titulo-acero">{t('Atributos', 'Attributes')}</h2>
      <section className="panel panel-acento-acero">
        <StatBarra nombre={t('Fuerza', 'Strength')} Icono={IconoEntreno} valor={fuerza} tono="forja" />
        <StatBarra nombre={t('Resistencia', 'Endurance')} Icono={IconoPasos} valor={resistencia} tono="bosque" />
        <StatBarra nombre={t('Constancia', 'Consistency')} Icono={IconoRacha} valor={constancia} tono="acero" />
      </section>
    </>
  )
}

function UltimasGestas({ estado, irA }) {
  const ultimos = Object.entries(estado.progreso.logros)
    .map(([id, fecha]) => ({ logro: logroPorId(id), fecha }))
    .filter((x) => x.logro)
    .reverse() // los del mismo día, del último al primero
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 3)
  if (ultimos.length === 0) return null
  return (
    <>
      <h2 className="titulo-seccion">{t('Últimas gestas', 'Latest feats')}</h2>
      <button type="button" className="panel gestas" onClick={() => irA('progreso', { ver: 'logros' })}>
        {ultimos.map(({ logro, fecha }) => (
          <span key={logro.id} className="gesta">
            <span className="gesta-icono" aria-hidden="true">{logro.icono}</span>
            <span className="gesta-texto">
              <strong>{nombreLogro(logro)}</strong>
              <span className="texto-suave">{descLogro(logro)}</span>
            </span>
            <span className="texto-suave gesta-fecha">{formatearFecha(fecha)}</span>
          </span>
        ))}
      </button>
    </>
  )
}

export default function Home({ estado, actualizarEstado, aplicarEvento, irA, avisar, susurro, cerrarSusurro }) {
  const [gesta, setGesta] = useState(false)
  const comunes = { estado, actualizarEstado, aplicarEvento, irA, avisar }

  return (
    <div className="vista">
      {estado.sesionActiva && <SesionEnCurso sesion={estado.sesionActiva} irA={irA} />}
      <Cabecera estado={estado} />
      {susurro && (
        <TarjetaAviso icono="🌿" onCerrar={cerrarSusurro}>
          {susurro.lineas.map((linea) => <p key={linea}>{linea}</p>)}
        </TarjetaAviso>
      )}
      <Avisos {...comunes} />
      {hayPrimerosPasos(estado) && <PrimerosPasos {...comunes} />}
      {!estado.sesionActiva && <HoyToca {...comunes} />}
      <Semana {...comunes} />
      <Registro {...comunes} />
      <Suplementos {...comunes} />
      <MetaCercana {...comunes} />
      <Atributos estado={estado} />
      <UltimasGestas estado={estado} irA={irA} />
      <button type="button" className="btn rut-boton-ancho" onClick={() => setGesta(true)}>
        <IconoCompartir tam={20} /> {t('Compartir mi semana', 'Share my week')}
      </button>
      {gesta && <ModalGesta estado={estado} avisar={avisar} onCerrar={() => setGesta(false)} />}
    </div>
  )
}
