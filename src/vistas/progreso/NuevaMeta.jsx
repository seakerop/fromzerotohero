import { useState } from 'react'
import { MandoCantidad } from '../../components/MandosSerie.jsx'
import MiniEjercicio from '../../components/MiniEjercicio.jsx'
import Modal from '../../components/Modal.jsx'
import Opciones from '../../components/Opciones.jsx'
import SelectorEjercicios from '../../components/SelectorEjercicios.jsx'
import Stepper from '../../components/Stepper.jsx'
import { ejercicioDe } from '../../engine/biblioteca.js'
import { claveDia } from '../../engine/fechas.js'
import { fmtDeMeta, medidaDeMeta, objetivoSugerido, valorActualDeMeta } from '../../engine/metas.js'
import { medidaEfectiva } from '../../engine/motor.js'
import { ventanaPesoDe } from '../../engine/pesoMedia.js'
import { pasoDePeso } from '../../engine/sesion.js'
import { nombreEjercicio } from '../../i18n/catalogo.js'
import { t } from '../../i18n/idioma.js'

function MandoObjetivo({ estado, meta, valor, onCambiar }) {
  const comunes = { valor, onCambiar, grande: true, etiqueta: t('Objetivo', 'Target') }
  if (meta.tipo === 'peso') return <Stepper {...comunes} unidad="kg" paso={0.5} min={30} max={300} />
  if (meta.tipo === 'sesiones') return <Stepper {...comunes} paso={5} min={1} max={5000} />
  const medida = medidaDeMeta(estado, meta)
  if (medida === 'peso_reps') {
    return <Stepper {...comunes} unidad="kg" paso={pasoDePeso(ejercicioDe(estado, meta.ejercicioId).equipo)} min={0} max={600} />
  }
  return <MandoCantidad medida={medida} valor={valor} onCambiar={onCambiar} grande />
}

export default function NuevaMeta({ estado, alCrear, onCerrar }) {
  const [meta, setMeta] = useState({ tipo: 'marca' })
  const [objetivo, setObjetivo] = useState(null)
  const [horizonte, setHorizonte] = useState('medio')
  const [eligiendo, setEligiendo] = useState(false)

  function cambiar(nueva) {
    setMeta(nueva)
    setObjetivo(nueva.tipo === 'marca' && !nueva.ejercicioId ? null : objetivoSugerido(estado, nueva))
  }

  if (eligiendo) {
    return (
      <Modal titulo={t('Elige un ejercicio', 'Pick an exercise')} abierto onCerrar={() => setEligiendo(false)}>
        <SelectorEjercicios
          estado={estado}
          alElegir={(ejercicio) => {
            cambiar({ tipo: 'marca', ejercicioId: ejercicio.id, medida: medidaEfectiva(estado, ejercicio.id) })
            setEligiendo(false)
          }}
        />
      </Modal>
    )
  }

  const ejercicio = meta.ejercicioId && ejercicioDe(estado, meta.ejercicioId)
  const lista = objetivo !== null
  const actual = lista ? valorActualDeMeta(estado, meta) : null
  const sinPeso = meta.tipo === 'peso' && actual === null // no hay de dónde partir
  // El peso puede ir hacia arriba o hacia abajo; lo demás solo hacia arriba.
  const yaEsta = lista && actual !== null && (meta.tipo === 'peso' ? objetivo === actual : objetivo <= actual)

  function crear() {
    alCrear({ id: `meta-${Date.now()}`, ...meta, objetivo, inicial: actual || 0, horizonte, creadaEl: claveDia(), cumplidaEl: null })
  }

  return (
    <Modal
      titulo={t('Nueva meta', 'New goal')}
      abierto
      conservar={lista}
      onCerrar={onCerrar}
      pie={<button type="button" className="btn btn-primario" onClick={crear} disabled={!lista || yaEsta || sinPeso}>{t('Crear meta', 'Create goal')}</button>}
    >
      <div className="meta-form">
        <Opciones
          etiqueta={t('Qué quieres seguir', 'What you want to follow')}
          opciones={[
            ['marca', t('Un ejercicio', 'An exercise')],
            ['sesiones', t('Entrenos', 'Workouts')],
            ['peso', t('Mi peso', 'My weight')],
          ]}
          valor={meta.tipo}
          onCambiar={(tipo) => cambiar({ tipo })}
        />

        {meta.tipo === 'marca' && (
          <button type="button" className="btn meta-ejercicio" onClick={() => setEligiendo(true)}>
            {ejercicio ? <><MiniEjercicio id={ejercicio.id} /><span>{nombreEjercicio(ejercicio)}</span></> : t('Elegir ejercicio', 'Pick exercise')}
          </button>
        )}
        {ejercicio && ejercicio.medida === 'peso_reps' && (
          <Opciones
            etiqueta={t('En qué se mide', 'What it is measured in')}
            opciones={[['peso_reps', t('En kilos', 'In kilos')], ['reps', t('En repeticiones', 'In reps')]]}
            valor={meta.medida}
            onCambiar={(medida) => cambiar({ ...meta, medida })}
          />
        )}

        {sinPeso && (
          <p className="texto-suave">
            {t(
              'Hace falta saber de dónde partes: apunta antes tu peso en la pestaña Cuerpo.',
              'It needs to know where you start from: log your weight in the Body tab first.'
            )}
          </p>
        )}
        {lista && !sinPeso && (
          <>
            <div className="meta-objetivo">
              <span className="etiqueta">{t('Quiero llegar a', 'I want to reach')}</span>
              <MandoObjetivo estado={estado} meta={meta} valor={objetivo} onCambiar={setObjetivo} />
              <p className="texto-suave">
                {actual === null
                  ? t('Aún no lo has hecho: partes de cero.', 'You have not done it yet: you start from zero.')
                  : `${t('Ahora', 'Now')}: ${fmtDeMeta(estado, meta, actual)}`}
                {yaEsta && ` · ${t('ya estás ahí', 'you are already there')}`}
              </p>
            </div>
            <div>
              <span className="etiqueta">{t('Plazo, más o menos', 'Term, roughly')}</span>
              <Opciones
                etiqueta={t('Plazo', 'Term')}
                opciones={[['corto', t('Corto', 'Short')], ['medio', t('Medio', 'Mid')], ['largo', t('Largo', 'Long')]]}
                valor={horizonte}
                onCambiar={setHorizonte}
              />
            </div>
            {meta.tipo === 'peso' && (
              <p className="texto-suave nota">
                {t(
                  `Se mide con tu media de ${ventanaPesoDe(estado)} días, no con el dato de un día suelto. Es solo para ti: no da XP ni cuenta para los logros.`,
                  `It is measured with your ${ventanaPesoDe(estado)}-day average, not with a single day. It is just for you: it earns no XP and does not count towards achievements.`
                )}
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
