import { useState } from 'react'
import FilaEjercicio from '../../components/FilaEjercicio.jsx'
import { MandoCantidad, MandoPeso } from '../../components/MandosSerie.jsx'
import Modal from '../../components/Modal.jsx'
import Ordenar from '../../components/Ordenar.jsx'
import SelectorEjercicios from '../../components/SelectorEjercicios.jsx'
import Stepper from '../../components/Stepper.jsx'
import Volver from '../../components/Volver.jsx'
import { crearEjercicio, ejercicioDe } from '../../engine/biblioteca.js'
import { historicoEjercicio } from '../../engine/motor.js'
import { editarDia, mover, reponer } from '../../engine/rutinas.js'
import { objetivoNuevo, pesoDePartida } from '../../engine/sesion.js'
import { nombreEjercicio } from '../../i18n/catalogo.js'
import { fmtKg, fmtSeries } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'
import { textoObjetivo } from './Recomendadas.jsx'

function Objetivo({ ejercicio, objetivo, ultimaVez, onCambiar }) {
  return (
    <>
      <div className="obj-mandos">
        <div>
          <span className="etiqueta">{t('Series', 'Sets')}</span>
          <Stepper
            etiqueta={t('Series', 'Sets')}
            min={1}
            max={10}
            valor={objetivo.seriesObjetivo}
            onCambiar={(seriesObjetivo) => onCambiar({ seriesObjetivo })}
          />
        </div>
        <div>
          <span className="etiqueta">{t('En cada serie', 'In each set')}</span>
          <MandoCantidad
            medida={ejercicio.medida}
            valor={objetivo.repsObjetivo}
            onCambiar={(repsObjetivo) => onCambiar({ repsObjetivo })}
          />
        </div>
        {ejercicio.medida === 'peso_reps' && !ultimaVez && (
          <div className="obj-peso">
            <span className="etiqueta">{t('Peso para empezar', 'Starting weight')}</span>
            <MandoPeso
              ejercicio={ejercicio}
              valor={objetivo.pesoObjetivoKg ?? pesoDePartida(ejercicio)}
              onCambiar={(pesoObjetivoKg) => onCambiar({ pesoObjetivoKg })}
            />
          </div>
        )}
      </div>
      {ultimaVez && (
        <p className="texto-suave obj-nota">
          {t('Al entrenar te saldrá lo de tu última vez:', 'When you train you will see your last time:')}{' '}
          {fmtSeries(ejercicio.medida, ultimaVez.series)}
        </p>
      )}
    </>
  )
}

export default function EditorDia({ estado, actualizarEstado, avisar, rutina, dia, alVolver }) {
  // El primero nace desplegado: enseña que los demás también se abren.
  const [abierto, setAbierto] = useState(dia.ejercicios[0]?.ejercicioId ?? null)
  const [eligiendo, setEligiendo] = useState(false)
  const editar = (fn) => actualizarEstado((e) => editarDia(e, rutina.id, dia.id, fn))
  const editarLista = (fn) => editar((d) => ({ ...d, ejercicios: fn(d.ejercicios) }))

  function anadir(ejercicio) {
    editarLista((lista) => [...lista, objetivoNuevo(ejercicio)])
    setAbierto(ejercicio.id)
    setEligiendo(false)
  }

  function crearYAnadir(datos) {
    const { estado: nuevo, ejercicio } = crearEjercicio(estado, datos)
    actualizarEstado((e) => ({ ...e, ejercicios: nuevo.ejercicios }))
    anadir(ejercicio)
  }

  function quitar(i) {
    const quitado = dia.ejercicios[i]
    editarLista((lista) => lista.filter((x) => x.ejercicioId !== quitado.ejercicioId))
    const nombre = nombreEjercicio(ejercicioDe(estado, quitado.ejercicioId))
    avisar(t(`${nombre}: quitado`, `${nombre}: removed`), 'info', {
      texto: t('Deshacer', 'Undo'),
      alPulsar: () => editarLista((lista) => reponer(lista, i, quitado, 'ejercicioId')),
    })
  }

  return (
    <div className="vista">
      <Volver a={rutina.nombre || t('Rutina', 'Routine')} alPulsar={alVolver} />
      <label className="etiqueta" htmlFor="dia-nombre">{t('Nombre del día', 'Day name')}</label>
      <input
        id="dia-nombre"
        className="input rut-nombre"
        value={dia.nombre}
        onChange={(ev) => editar((d) => ({ ...d, nombre: ev.target.value }))}
        placeholder={t('Torso, Pierna, Empuje…', 'Upper, Legs, Push…')}
        autoComplete="off"
      />

      <h2 className="titulo-seccion">{t('Ejercicios', 'Exercises')}</h2>
      {dia.ejercicios.length === 0 && (
        <p className="texto-suave rut-vacio">
          {t('Aún no hay ejercicios. Añade el primero y dale forma a este día.', 'No exercises yet. Add the first one and give this day its shape.')}
        </p>
      )}
      {dia.ejercicios.map((objetivo, i) => {
        const ejercicio = ejercicioDe(estado, objetivo.ejercicioId)
        const esteAbierto = abierto === ejercicio.id
        // El peso para empezar deja de contar en cuanto lo haces una vez.
        const { ultimaVez } = historicoEjercicio(estado, ejercicio.id)
        const conPeso = ejercicio.medida === 'peso_reps' && !ultimaVez && objetivo.pesoObjetivoKg
        const peso = conPeso ? ` · ${fmtKg(objetivo.pesoObjetivoKg)}` : ''
        return (
          <div key={ejercicio.id} className={esteAbierto ? 'panel obj' : 'obj'}>
            <FilaEjercicio
              estado={estado}
              ejercicio={ejercicio}
              detalle={textoObjetivo(ejercicio, objetivo) + peso}
              abierta={esteAbierto}
              alPulsar={() => setAbierto(esteAbierto ? null : ejercicio.id)}
            />
            {esteAbierto && (
              <>
                <Objetivo
                  ejercicio={ejercicio}
                  objetivo={objetivo}
                  ultimaVez={ultimaVez}
                  onCambiar={(cambio) => editarLista((lista) => lista.map((x) => (x.ejercicioId === ejercicio.id ? { ...x, ...cambio } : x)))}
                />
                <Ordenar
                  que={nombreEjercicio(ejercicio)}
                  i={i}
                  total={dia.ejercicios.length}
                  alMover={(dir) => editarLista((lista) => mover(lista, i, dir))}
                  alQuitar={() => quitar(i)}
                />
              </>
            )}
          </div>
        )
      })}

      <button type="button" className="btn rut-boton-ancho" onClick={() => setEligiendo(true)}>＋ {t('Añadir ejercicio', 'Add exercise')}</button>
      {dia.ejercicios.length > 0 && (
        <button type="button" className="btn btn-primario btn-grande rut-listo" onClick={alVolver}>{t('Día listo', 'Day ready')}</button>
      )}
      <p className="texto-suave rut-autosave">{t('Los cambios se guardan solos.', 'Changes save themselves.')}</p>

      {eligiendo && (
        <Modal titulo={t('Añadir ejercicio', 'Add exercise')} abierto onCerrar={() => setEligiendo(false)}>
          <SelectorEjercicios
            estado={estado}
            yaPuestos={dia.ejercicios.map((x) => x.ejercicioId)}
            alElegir={anadir}
            alCrear={crearYAnadir}
          />
        </Modal>
      )}
    </div>
  )
}
