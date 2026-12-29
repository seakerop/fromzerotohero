import { useState } from 'react'
import FilaEjercicio from '../../components/FilaEjercicio.jsx'
import { TiraMinis } from '../../components/MiniEjercicio.jsx'
import Opciones from '../../components/Opciones.jsx'
import Volver from '../../components/Volver.jsx'
import { EQUIPOS, plantillasFiltradas } from '../../data/plantillas-rutinas.js'
import { ejercicioDe } from '../../engine/biblioteca.js'
import { guiaNovato, nombreDiaPlantilla, nombreEquipoPlantilla, plantillaTexto } from '../../i18n/catalogo.js'
import { fmtSegundos } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

const DIAS = [2, 3, 4, 5]

// «3 × 8», «3 × 30 s», «20 min».
export function textoObjetivo(ejercicio, { seriesObjetivo, repsObjetivo }) {
  if (ejercicio.medida === 'tiempo') return seriesObjetivo === 1 ? `${repsObjetivo} min` : `${seriesObjetivo} × ${repsObjetivo} min`
  return `${seriesObjetivo} × ${ejercicio.medida === 'segundos' ? fmtSegundos(repsObjetivo) : repsObjetivo}`
}

function DiaPlantilla({ estado, plantilla, i }) {
  const [abierto, setAbierto] = useState(false)
  const { ejercicios } = plantilla.dias[i]
  return (
    <div className="pl-dia">
      <button type="button" className="pl-dia-cab" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        <strong>{nombreDiaPlantilla(plantilla, i)}</strong>
        <span className="texto-suave">{abierto ? t('Ocultar', 'Hide') : t('Ver ejercicios', 'See exercises')}</span>
      </button>
      {abierto
        ? ejercicios.map((obj) => {
            const ejercicio = ejercicioDe(estado, obj.ejercicioId)
            return <FilaEjercicio key={obj.ejercicioId} estado={estado} ejercicio={ejercicio} detalle={textoObjetivo(ejercicio, obj)} />
          })
        : <TiraMinis ejercicios={ejercicios} />}
    </div>
  )
}

export default function Recomendadas({ estado, alVolver, alUsar }) {
  const { diasPlanificados, dondeEntrena = 'gym' } = estado.ajustes
  const [equipo, setEquipo] = useState(dondeEntrena)
  const [dias, setDias] = useState(Math.min(5, Math.max(2, diasPlanificados.length || 3)))
  const [verGuia, setVerGuia] = useState(false)
  const opciones = plantillasFiltradas(dias, equipo)

  return (
    <div className="vista">
      <Volver a={t('Rutinas', 'Routines')} alPulsar={alVolver} />
      <h1 className="vista-titulo">{t('Rutinas recomendadas', 'Recommended routines')}</h1>
      <p className="texto-suave vista-intro">
        {t(
          'Para empezar sin perderse: usa una tal cual y con las semanas la haces tuya.',
          'To start without getting lost: use one as is and over the weeks make it yours.'
        )}
      </p>

      <h2 className="titulo-seccion">{t('Dónde entrenas', 'Where you train')}</h2>
      <Opciones
        enFila
        etiqueta={t('Dónde entrenas', 'Where you train')}
        opciones={EQUIPOS.map(([id, nombre]) => [id, nombreEquipoPlantilla(id, nombre)])}
        valor={equipo}
        onCambiar={setEquipo}
      />
      <h2 className="titulo-seccion">{t('Días a la semana', 'Days per week')}</h2>
      <Opciones
        enFila
        etiqueta={t('Días a la semana', 'Days per week')}
        opciones={DIAS.map((n) => [n, `${n} ${t('días', 'days')}`])}
        valor={dias}
        onCambiar={setDias}
      />

      <section className="panel rut-guia">
        <button type="button" className="pl-dia-cab" aria-expanded={verGuia} onClick={() => setVerGuia(!verGuia)}>
          <strong>{t('La guía del novato', "The novice's guide")}</strong>
          <span className="texto-suave">{verGuia ? t('Ocultar', 'Hide') : t('Leer', 'Read')}</span>
        </button>
        {verGuia && <ul>{guiaNovato().map((linea) => <li key={linea}>{linea}</li>)}</ul>}
      </section>

      {opciones.length === 0 && (
        <section className="panel vacio">
          <p>{t(`Sin gimnasio, con ${dias} días lo honesto es otra cosa.`, `Without a gym, with ${dias} days the honest answer is something else.`)}</p>
          <p className="texto-suave">
            {t(
              'Usa el ciclo de 3 días y repítelo; los días extra, paseo largo o cardio suave. Más días no es mejor: se mejora al recuperarse.',
              'Use the 3-day cycle and repeat it; on the extra days, a long walk or easy cardio. More days is not better: you improve as you recover.'
            )}
          </p>
          <button type="button" className="btn" onClick={() => setDias(3)}>{t('Ver las de 3 días', 'See the 3-day ones')}</button>
        </section>
      )}

      {opciones.map((plantilla) => {
        const { nombre, resumen, porQue, consejo } = plantillaTexto(plantilla)
        return (
          <section key={plantilla.id} className="panel panel-acento-oro pl">
            <h2 className="pl-nombre">{nombre}</h2>
            <p className="texto-suave">{resumen}</p>
            <p>{porQue}</p>
            {plantilla.dias.map((_, i) => <DiaPlantilla key={i} estado={estado} plantilla={plantilla} i={i} />)}
            <p className="texto-suave">{consejo}</p>
            <button type="button" className="btn btn-primario btn-grande" onClick={() => alUsar(plantilla)}>
              {t('Usar esta rutina', 'Use this routine')}
            </button>
          </section>
        )
      })}
    </div>
  )
}
