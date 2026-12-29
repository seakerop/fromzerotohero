import BotonesInfo from '../../components/BotonesInfo.jsx'
import { IconoHecho, IconoMas } from '../../components/Iconos.jsx'
import MandosSerie from '../../components/MandosSerie.jsx'
import MiniEjercicio from '../../components/MiniEjercicio.jsx'
import { claveDia, formatearFecha } from '../../engine/fechas.js'
import { marcasDe } from '../../engine/historial.js'
import { historicoEjercicio } from '../../engine/motor.js'
import { siguientePaso } from '../../engine/progresion.js'
import { objetivoDe, pesoDePartida } from '../../engine/sesion.js'
import { nombreEjercicio } from '../../i18n/catalogo.js'
import { contar, fmtKg, fmtMarca, fmtSegundos, fmtSerie, fmtSeries } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

// Un ejercicio que no es el que estás haciendo: una línea.
export function EjercicioPlegado({ ejercicio, series, alAbrir }) {
  const hechas = series.filter((s) => s.hecha)
  const completo = series.length > 0 && hechas.length === series.length
  const detalle = hechas.length > 0
    ? fmtSeries(ejercicio.medida, hechas)
    : `${contar(series.length, t('serie', 'set'), t('series', 'sets'))}${series[0] ? ` · ${fmtSerie(ejercicio.medida, series[0])}` : ''}`
  return (
    <button type="button" className={completo ? 'ses-plegado ses-completo' : 'ses-plegado'} onClick={alAbrir} aria-expanded="false">
      <MiniEjercicio id={ejercicio.id} />
      <span className="ses-plegado-texto">
        <span className="ses-plegado-nombre">{nombreEjercicio(ejercicio)}</span>
        <span className="texto-suave ses-plegado-detalle">{detalle}</span>
      </span>
      {completo
        ? <span className="ses-plegado-ok"><IconoHecho tam={22} /></span>
        : <span className="texto-suave ses-plegado-cuenta">{hechas.length}/{series.length}</span>}
    </button>
  )
}

function textoPropuesta(p) {
  if (p.tipo === 'peso') {
    return t(`Ya dominas este peso: prueba ${fmtKg(p.pesoKg)} × ${p.reps}.`, `You own this weight: try ${fmtKg(p.pesoKg)} × ${p.reps}.`)
  }
  if (p.tipo === 'retomar') {
    const semanas = Math.round(p.dias / 7)
    return t(
      `Han pasado ${semanas} semanas: vuelve con calma, ${fmtKg(p.pesoKg)} × ${p.reps}.`,
      `It has been ${semanas} weeks: ease back in with ${fmtKg(p.pesoKg)} × ${p.reps}.`
    )
  }
  if (p.tipo === 'segundos') return t(`Prueba a aguantar ${fmtSegundos(p.reps)}.`, `Try to hold for ${fmtSegundos(p.reps)}.`)
  if (p.tipo === 'reps') {
    return t(`Una más que tu mejor serie serían ${p.reps}.`, `One more than your best set would be ${p.reps}.`)
  }
  return t(
    `Cuando hagas ${p.reps} en todas las series, sube a ${fmtKg(p.luegoKg)}.`,
    `Once you hit ${p.reps} on every set, move up to ${fmtKg(p.luegoKg)}.`
  )
}

function textoPrimeraVez(ejercicio) {
  if (ejercicio.medida !== 'peso_reps') {
    return t('Primera vez: hoy marcas tu punto de partida.', 'First time: today you set your starting point.')
  }
  if (ejercicio.equipo === 'corporal') {
    return t('Primera vez. Sin lastre, déjalo en 0 kg: lo que cuenta son las repeticiones.', 'First time. With no added weight, leave it at 0 kg: the reps are what counts.')
  }
  const pista = t('Elige un peso con el que aún podrías hacer dos o tres más.', 'Pick a weight that leaves you two or three reps to spare.')
  const barra = pesoDePartida(ejercicio)
  return barra > 0
    ? `${t(`Primera vez. La barra vacía ya pesa ${fmtKg(barra)}.`, `First time. The empty bar already weighs ${fmtKg(barra)}.`)} ${pista}`
    : `${t('Primera vez.', 'First time.')} ${pista}`
}

const SE_PUEDE_USAR = ['peso', 'retomar', 'segundos']

function Propuesta({ propuesta, series, alUsar }) {
  const pendientes = series.filter((s) => !s.hecha)
  const puesta = pendientes.every((s) => s.reps === propuesta.reps && s.pesoKg === (propuesta.pesoKg ?? s.pesoKg))
  return (
    <div className="ses-propuesta">
      <span>{textoPropuesta(propuesta)}</span>
      {SE_PUEDE_USAR.includes(propuesta.tipo) && !puesta && (
        <button type="button" className="btn" onClick={() => alUsar(propuesta)}>{t('Usar', 'Use')}</button>
      )}
    </div>
  )
}

function LineaSerie({ n, medida, serie, alAbrir, alMarcar }) {
  const texto = fmtSerie(medida, serie)
  return (
    <li className={serie.hecha ? 'serie serie-hecha' : 'serie'}>
      <button type="button" className="serie-texto" onClick={alAbrir} aria-label={t(`Cambiar la serie ${n}: ${texto}`, `Edit set ${n}: ${texto}`)}>
        <span className="serie-num">{n}</span>
        {texto}
      </button>
      <button
        type="button"
        className="serie-check"
        aria-pressed={serie.hecha}
        aria-label={t(`Serie ${n} hecha`, `Set ${n} done`)}
        onClick={alMarcar}
      >
        <IconoHecho tam={20} />
      </button>
    </li>
  )
}

function SerieActual({ n, total, ejercicio, serie, onCambiar, alListo }) {
  return (
    <li className="serie-actual">
      <div className="serie-actual-titulo">{t(`Serie ${n} de ${total}`, `Set ${n} of ${total}`)}</div>
      <div className="serie-actual-cuerpo">
        <MandosSerie ejercicio={ejercicio} serie={serie} onCambiar={onCambiar} grande />
        <button
          type="button"
          className="serie-listo"
          onClick={alListo}
          aria-label={serie.hecha ? t(`Guardar la serie ${n}`, `Save set ${n}`) : t(`Serie ${n} hecha`, `Set ${n} done`)}
        >
          <IconoHecho tam={32} />
        </button>
      </div>
    </li>
  )
}

// El ejercicio que estás haciendo. `iSerie`: la serie con los mandos grandes.
export function EjercicioAbierto({
  estado, sesion, ejercicio, series, iSerie,
  alCambiar, alMarcar, alAbrirSerie, alUsarPropuesta, alAnadirSerie, alQuitarSerie, alAbrirMenu,
}) {
  const { medida } = ejercicio
  const { ultimaVez } = historicoEjercicio(estado, ejercicio.id)
  const marca = marcasDe(estado, ejercicio.id)
  const objetivo = objetivoDe(estado, sesion, ejercicio.id)
  const propuesta = sesion.fechaObjetivo ? null : siguientePaso(estado, ejercicio.id, objetivo, claveDia())
  const nota = estado.notas && estado.notas[ejercicio.id]

  return (
    <>
      <header className="ses-cab-ej">
        <MiniEjercicio id={ejercicio.id} />
        <div>
          <h2 className="ses-nombre">{nombreEjercicio(ejercicio)}</h2>
          <div className="ses-botones">
            <BotonesInfo estado={estado} ejercicio={ejercicio} />
            <button type="button" className="rut-info" onClick={alAbrirMenu} aria-label={t('Más opciones', 'More options')}>
              <IconoMas tam={20} />
            </button>
          </div>
        </div>
      </header>

      {nota && <p className="ses-nota">{nota}</p>}
      <p className="ses-ultima">
        {ultimaVez ? (
          <>
            <span className="texto-suave">{t('Última vez', 'Last time')} ({formatearFecha(ultimaVez.fecha)}):</span>{' '}
            {fmtSeries(medida, ultimaVez.series)}
            <br />
            <span className="texto-suave">{t('Mejor marca', 'Best mark')}:</span> {fmtMarca(marca.medida, marca.mejor)}
          </>
        ) : (
          <span className="texto-suave">
            {textoPrimeraVez(ejercicio)}
          </span>
        )}
      </p>
      {propuesta && <Propuesta propuesta={propuesta} series={series} alUsar={alUsarPropuesta} />}

      <ol className="series">
        {series.map((serie, i) => (i === iSerie ? (
          <SerieActual
            key={i}
            n={i + 1}
            total={series.length}
            ejercicio={ejercicio}
            serie={serie}
            onCambiar={(cambio) => alCambiar(i, cambio)}
            alListo={() => (serie.hecha ? alAbrirSerie(null) : alMarcar(i))}
          />
        ) : (
          <LineaSerie
            key={i}
            n={i + 1}
            medida={medida}
            serie={serie}
            alAbrir={() => alAbrirSerie(i)}
            alMarcar={() => alMarcar(i)}
          />
        )))}
      </ol>

      <div className="ses-pie">
        <button type="button" className="btn btn-fantasma" onClick={alAnadirSerie}>＋ {t('Serie', 'Set')}</button>
        {series.length > 1 && series.some((s) => !s.hecha) && (
          <button type="button" className="btn btn-fantasma" onClick={alQuitarSerie}>− {t('Serie', 'Set')}</button>
        )}
      </div>
    </>
  )
}
