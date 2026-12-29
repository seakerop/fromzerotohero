import { useState } from 'react'
import Cifras from '../../components/Cifras.jsx'
import GraficasEjercicio from '../../components/GraficasEjercicio.jsx'
import MiniEjercicio from '../../components/MiniEjercicio.jsx'
import Vacio from '../../components/Vacio.jsx'
import { claveDia, formatearFecha } from '../../engine/fechas.js'
import { ejerciciosHechos, marcasDe, semanasDeEntreno } from '../../engine/historial.js'
import { repeticionesSinPeso, volumenTotal } from '../../engine/logros.js'
import { nombreEjercicio } from '../../i18n/catalogo.js'
import { contar, fmtMejora, fmtNum, fmtVolumen } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

const DE_ENTRADA = 8

// Lo movido cada semana. Tocar una barra cuenta esa semana.
function Semanas({ estado }) {
  const semanas = semanasDeEntreno(estado, claveDia())
  const [elegida, setElegida] = useState(null)
  if (semanas.length === 0) return null

  const conKilos = semanas.some((s) => s.kg > 0)
  const valor = (s) => (conKilos ? s.kg : s.series)
  const max = Math.max(...semanas.map(valor))
  const activa = semanas.find((s) => s.lunes === elegida) || semanas[semanas.length - 1]
  const series = (s) => contar(s.series, t('serie', 'set'), t('series', 'sets'))
  const entrenos = (s) => contar(s.entrenos, t('entreno', 'workout'), t('entrenos', 'workouts'))
  const principal = (s) => (conKilos ? fmtVolumen(s.kg) : series(s))

  return (
    <>
      <h2 className="titulo-seccion titulo-brasa">{t('Semana a semana', 'Week by week')}</h2>
      <section className="panel panel-acento-brasa">
        <p className="barras-dato" aria-live="polite">
          <strong>{principal(activa)}</strong>
          <span className="texto-suave">
            {t('Semana del', 'Week of')} {formatearFecha(activa.lunes)} · {entrenos(activa)}{conKilos && ` · ${series(activa)}`}
          </span>
        </p>
        <div className="barras">
          {semanas.map((s, i) => (
            <button
              key={s.lunes}
              type="button"
              className={s === activa ? 'barras-semana barras-activa' : 'barras-semana'}
              aria-pressed={s === activa}
              aria-label={`${t('Semana del', 'Week of')} ${formatearFecha(s.lunes)}: ${principal(s)}`}
              onClick={() => setElegida(s.lunes)}
            >
              <span className="barras-hueco"><span style={{ height: `${(valor(s) / max) * 100}%` }} /></span>
              <span className="barras-fecha">{(semanas.length - 1 - i) % 4 === 0 && <span>{formatearFecha(s.lunes)}</span>}</span>
            </button>
          ))}
        </div>
      </section>
    </>
  )
}

// La marca de cada sesión en una línea diminuta, solo para ver hacia dónde va.
function Chispa({ valores }) {
  const min = Math.min(...valores)
  const rango = Math.max(...valores) - min
  if (valores.length < 2) return null
  const puntos = valores.map((v, i) => {
    const x = 2 + (i / (valores.length - 1)) * 52
    const y = rango === 0 ? 12 : 21 - ((v - min) / rango) * 18
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  return (
    <svg className="chispa" viewBox="0 0 56 24" aria-hidden="true">
      <polyline points={puntos.join(' ')} />
    </svg>
  )
}

function Ejercicio({ estado, ejercicio, veces, abierto, alPulsar }) {
  const { medida, marcas, primera, mejor } = marcasDe(estado, ejercicio.id)
  return (
    <div className={abierto ? 'fue fue-abierto' : 'fue'}>
      <button type="button" className="filaej-cuerpo" onClick={alPulsar} aria-expanded={abierto}>
        <MiniEjercicio id={ejercicio.id} />
        <span className="filaej-texto">
          <span className="filaej-nombre">{nombreEjercicio(ejercicio)}</span>
          <span className="texto-suave filaej-detalle">
            <span className="fue-marca">{fmtMejora(medida, primera, mejor)}</span> · {contar(veces, t('sesión', 'session'), t('sesiones', 'sessions'))}
          </span>
        </span>
        <Chispa valores={marcas.map((m) => m.valor)} />
      </button>
      {abierto && <GraficasEjercicio estado={estado} ejercicio={ejercicio} conResumen={false} />}
    </div>
  )
}

export default function Fuerza({ estado, irA }) {
  const [abierto, setAbierto] = useState(null)
  const [todos, setTodos] = useState(false)
  const hechos = ejerciciosHechos(estado)

  if (hechos.length === 0) {
    return (
      <Vacio
        titulo={t('Aquí se verá tu fuerza', 'Your strength will show here')}
        accion={{ texto: t('Ir a Entreno', 'Go to Workout'), alPulsar: () => irA('entreno') }}
      >
        {t(
          'Desde el primer entreno: cuánto mueves cada semana y cómo mejoras en cada ejercicio.',
          'From your first workout on: how much you move each week and how you improve on every exercise.'
        )}
      </Vacio>
    )
  }

  const { sesionesTotales, prsTotales } = estado.progreso.contadores
  const kilos = volumenTotal(estado)
  const visibles = todos ? hechos : hechos.slice(0, DE_ENTRADA)

  return (
    <>
      <Cifras
        datos={[
          [fmtNum(sesionesTotales), sesionesTotales === 1 ? t('entreno', 'workout') : t('entrenos', 'workouts')],
          [fmtNum(prsTotales), prsTotales === 1 ? t('récord', 'record') : t('récords', 'records')],
          kilos > 0
            ? [fmtVolumen(kilos), t('movidos', 'moved')]
            : [fmtNum(repeticionesSinPeso(estado)), t('repeticiones', 'reps')],
        ]}
      />
      <Semanas estado={estado} />
      <h2 className="titulo-seccion">{t('Por ejercicio', 'By exercise')}</h2>
      <section className="panel fue-lista">
        {visibles.map(({ ejercicio, veces }) => (
          <Ejercicio
            key={ejercicio.id}
            estado={estado}
            ejercicio={ejercicio}
            veces={veces}
            abierto={abierto === ejercicio.id}
            alPulsar={() => setAbierto(abierto === ejercicio.id ? null : ejercicio.id)}
          />
        ))}
      </section>
      {visibles.length < hechos.length && (
        <button type="button" className="btn rut-boton-ancho" onClick={() => setTodos(true)}>
          {t(`Ver los ${hechos.length} ejercicios`, `See all ${hechos.length} exercises`)}
        </button>
      )}
    </>
  )
}
