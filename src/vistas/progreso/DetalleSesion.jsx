import { useState } from 'react'
import Confirmar from '../../components/Confirmar.jsx'
import { IconoQuitar } from '../../components/Iconos.jsx'
import MandosSerie from '../../components/MandosSerie.jsx'
import MiniEjercicio from '../../components/MiniEjercicio.jsx'
import Modal from '../../components/Modal.jsx'
import { ejercicioDe } from '../../engine/biblioteca.js'
import { formatearFechaConDia } from '../../engine/fechas.js'
import { borrarSesion, corregirSesion } from '../../engine/motor.js'
import { nombreEjercicio } from '../../i18n/catalogo.js'
import { fmtSerie, fmtSeries } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'
import { textoDeSesion } from './resumen.js'

function Ejercicio({ ejercicio, children }) {
  return (
    <div className="detses-ej">
      <MiniEjercicio id={ejercicio.id} />
      <div>
        <strong>{nombreEjercicio(ejercicio)}</strong>
        {children}
      </div>
    </div>
  )
}

// Corregir lo apuntado: se toca una serie y salen sus mandos.
function Editor({ estado, ejercicios, onCambiar }) {
  const [abierta, setAbierta] = useState(null) // 'ejercicio-serie'
  const cambiar = (iEj, fn) => onCambiar(ejercicios.map((ej, i) => (i === iEj ? { ...ej, series: fn(ej.series) } : ej)))

  return ejercicios.map((ej, iEj) => {
    const ejercicio = ejercicioDe(estado, ej.ejercicioId)
    return (
      <Ejercicio key={iEj} ejercicio={ejercicio}>
        {ej.series.length === 0 && <p className="texto-suave">{t('Sin series: se quitará al guardar', 'No sets: it will be removed on save')}</p>}
        {ej.series.map((serie, iSerie) => {
          const clave = `${iEj}-${iSerie}`
          const texto = fmtSerie(ejercicio.medida, serie)
          return (
            <div key={clave} className={abierta === clave ? 'detses-serie detses-abierta' : 'detses-serie'}>
              <button
                type="button"
                className="serie-texto"
                aria-expanded={abierta === clave}
                onClick={() => setAbierta(abierta === clave ? null : clave)}
              >
                <span className="serie-num">{iSerie + 1}</span>
                {texto}
              </button>
              <button
                type="button"
                className="rut-info"
                aria-label={t(`Quitar la serie ${iSerie + 1}: ${texto}`, `Remove set ${iSerie + 1}: ${texto}`)}
                onClick={() => { setAbierta(null); cambiar(iEj, (series) => series.filter((_, i) => i !== iSerie)) }}
              >
                <IconoQuitar tam={19} />
              </button>
              {abierta === clave && (
                <MandosSerie
                  ejercicio={ejercicio}
                  serie={serie}
                  onCambiar={(cambio) => cambiar(iEj, (series) => series.map((s, i) => (i === iSerie ? { ...s, ...cambio } : s)))}
                />
              )}
            </div>
          )
        })}
      </Ejercicio>
    )
  })
}

export default function DetalleSesion({ estado, sesion, actualizarEstado, avisar, onCerrar }) {
  const [edicion, setEdicion] = useState(null) // ejercicios en edición
  const [borrando, setBorrando] = useState(false)
  const quedaAlgo = edicion && edicion.some((ej) => ej.series.length > 0)
  // Si completaba la semana, el premio de la semana también se va.
  const xpQueSeVa = borrando ? estado.progreso.xp - borrarSesion(estado, sesion.id).progreso.xp : 0
  const deLaSemana = Math.max(0, xpQueSeVa - sesion.xpGanado)

  function guardar() {
    actualizarEstado((e) => corregirSesion(e, sesion.id, edicion))
    setEdicion(null)
    avisar(t('Entreno corregido', 'Workout fixed'))
  }

  function borrar() {
    actualizarEstado((e) => borrarSesion(e, sesion.id))
    onCerrar()
    avisar(t('Entreno borrado', 'Workout deleted'))
  }

  const pie = edicion ? (
    <>
      <button type="button" className="btn" onClick={() => setEdicion(null)}>{t('Cancelar', 'Cancel')}</button>
      <button type="button" className="btn btn-primario" onClick={guardar} disabled={!quedaAlgo}>{t('Guardar', 'Save')}</button>
    </>
  ) : (
    <>
      <button type="button" className="btn btn-fantasma" onClick={() => setBorrando(true)}>{t('Borrar', 'Delete')}</button>
      <button type="button" className="btn" onClick={() => setEdicion(sesion.ejercicios)}>{t('Corregir', 'Fix')}</button>
    </>
  )

  return (
    <>
      <Modal titulo={sesion.nombreDia} abierto conservar={edicion !== null} onCerrar={onCerrar} pie={pie}>
        <div className="detses">
          <p className="texto-suave">
            {formatearFechaConDia(sesion.fecha)} · {textoDeSesion(sesion)}
            {sesion.xpGanado > 0 && ` · +${sesion.xpGanado} XP`}
          </p>
          {edicion ? <Editor estado={estado} ejercicios={edicion} onCambiar={setEdicion} /> : sesion.ejercicios.map((ej, i) => {
            const ejercicio = ejercicioDe(estado, ej.ejercicioId)
            return (
              <Ejercicio key={i} ejercicio={ejercicio}>
                {' '}
                {(sesion.prs || []).includes(ej.ejercicioId) && <span className="detses-record">{t('récord', 'record')}</span>}
                <p className="texto-suave">{fmtSeries(ejercicio.medida, ej.series)}</p>
              </Ejercicio>
            )
          })}
        </div>
      </Modal>
      {borrando && (
        <Confirmar titulo={t('¿Borrar este entreno?', 'Delete this workout?')} aceptar={t('Borrar', 'Delete')} onAceptar={borrar} onCerrar={() => setBorrando(false)}>
          <p>
            {xpQueSeVa > 0
              ? t(
                  `Se borra con sus series y se descuentan los ${xpQueSeVa - deLaSemana} XP que dio${deLaSemana > 0 ? ` y los ${deLaSemana} de la semana completa` : ''}. Tus logros y tu árbol se quedan como están.`,
                  `It goes with its sets, and the ${xpQueSeVa - deLaSemana} XP it gave${deLaSemana > 0 ? ` and the ${deLaSemana} for the full week` : ''} are deducted. Your achievements and your tree stay as they are.`
                )
              : t('Se borra con sus series. Tus logros y tu árbol se quedan como están.', 'It goes with its sets. Your achievements and your tree stay as they are.')}
          </p>
        </Confirmar>
      )}
    </>
  )
}
