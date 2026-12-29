import GraficaLinea from './GraficaLinea.jsx'
import { marcasDe } from '../engine/historial.js'
import { historicoEjercicio, progresoEjercicio, totalPorSesion } from '../engine/motor.js'
import { contar, fmtKg, fmtMarca, unidadDe } from '../i18n/formato.js'
import { t } from '../i18n/idioma.js'

// Tus números con un ejercicio: la mejor marca de cada sesión y todo lo que
// moviste en ella. Se usa en Progreso y en la ficha de estadísticas.
export default function GraficasEjercicio({ estado, ejercicio, conResumen = true }) {
  const { medida, marcas, mejor } = marcasDe(estado, ejercicio.id)
  const h = historicoEjercicio(estado, ejercicio.id)
  const unidad = unidadDe(medida)

  if (marcas.length === 0) {
    return (
      <p className="texto-suave estej-vacio">
        {t(
          'Aún no hay registros tuyos de este ejercicio. En cuanto completes una serie en un entreno, aquí empezará tu historia.',
          'No entries of yours for this exercise yet. The moment you complete a set in a workout, your story begins here.'
        )}
      </p>
    )
  }

  const conPeso = medida === 'peso_reps'
  const lineas = [{
    nombre: conPeso ? t('Peso', 'Weight') : t('Mejor serie', 'Best set'),
    color: 'var(--oro)',
    puntos: marcas.map((m) => ({ x: m.fecha, y: m.valor })),
  }]
  if (conPeso) {
    lineas.push({
      nombre: t('Máximo estimado', 'Estimated max'),
      color: 'var(--plata)',
      puntos: progresoEjercicio(estado, ejercicio.id).map((d) => ({ x: d.fecha, y: d.e1rmKg })),
    })
  }

  const totales = totalPorSesion(estado, ejercicio.id).map((x) => ({ x: x.fecha, y: x.total }))
  const nombreTotal = {
    peso_reps: t('Kilos movidos', 'Kilos moved'),
    reps: t('Repeticiones', 'Reps'),
    segundos: t('Segundos', 'Seconds'),
    tiempo: t('Minutos', 'Minutes'),
  }[medida]

  return (
    <div className="estej">
      {conResumen && (
        <div className="estej-chips">
          <span className="chip">{t('Mejor', 'Best')}: {fmtMarca(medida, mejor)}</span>
          {h.mejor1rmKg !== null && <span className="chip">{t('Máx. estimado', 'Est. max')}: {fmtKg(h.mejor1rmKg)}</span>}
          <span className="chip">{contar(h.vecesHecho, t('sesión', 'session'), t('sesiones', 'sessions'))}</span>
        </div>
      )}
      <h3 className="titulo-seccion estej-titulo">{t('Tu marca', 'Your best')}</h3>
      <GraficaLinea series={lineas} unidad={unidad} alto={165} />
      <h3 className="titulo-seccion estej-titulo titulo-bosque">{t('Total por sesión', 'Total per session')}</h3>
      <GraficaLinea series={[{ nombre: nombreTotal, color: 'var(--bosque-claro)', puntos: totales }]} unidad={unidad} alto={150} />
      {conPeso && (
        <p className="texto-suave estej-nota">
          {t(
            'El máximo estimado es lo que podrías levantar una sola vez, calculado a partir de tus series de hasta 12 repeticiones.',
            'The estimated max is what you could lift just once, worked out from your sets of up to 12 reps.'
          )}
        </p>
      )}
    </div>
  )
}
