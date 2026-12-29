import { useState } from 'react'
import Confirmar from '../../components/Confirmar.jsx'
import { TiraMinis } from '../../components/MiniEjercicio.jsx'
import Ordenar from '../../components/Ordenar.jsx'
import Volver from '../../components/Volver.jsx'
import { diaVacio, editarRutina, mover, reponer } from '../../engine/rutinas.js'
import { t } from '../../i18n/idioma.js'
import { resumenDeDia } from '../entreno/ElegirDia.jsx'

export default function EditorRutina({ estado, actualizarEstado, avisar, rutina, alVolver, alAbrirDia, alEntrenar }) {
  const [borrando, setBorrando] = useState(false)
  const editar = (fn) => actualizarEstado((e) => editarRutina(e, rutina.id, fn))
  const editarDias = (fn) => editar((r) => ({ ...r, dias: fn(r.dias) }))

  function anadirDia() {
    const nuevo = diaVacio(`${t('Día', 'Day')} ${rutina.dias.length + 1}`)
    editarDias((dias) => [...dias, nuevo])
    alAbrirDia(nuevo.id)
  }

  function quitarDia(i) {
    const quitado = rutina.dias[i]
    editarDias((dias) => dias.filter((d) => d.id !== quitado.id))
    avisar(t(`«${quitado.nombre || 'Día'}» borrado`, `“${quitado.nombre || 'Day'}” deleted`), 'info', {
      texto: t('Deshacer', 'Undo'),
      alPulsar: () => editarDias((dias) => reponer(dias, i, quitado)),
    })
  }

  function borrarRutina() {
    actualizarEstado((e) => ({ ...e, rutinas: e.rutinas.filter((r) => r.id !== rutina.id) }))
    alVolver()
    avisar(t('Rutina borrada', 'Routine deleted'))
  }

  return (
    <div className="vista">
      <Volver a={t('Rutinas', 'Routines')} alPulsar={alVolver} />
      <label className="etiqueta" htmlFor="rut-nombre">{t('Nombre de la rutina', 'Routine name')}</label>
      <input
        id="rut-nombre"
        className="input rut-nombre"
        value={rutina.nombre}
        onChange={(ev) => editar((r) => ({ ...r, nombre: ev.target.value }))}
        placeholder={t('Torso / Pierna', 'Upper / Lower')}
        autoComplete="off"
      />

      <h2 className="titulo-seccion">{t('Días', 'Days')}</h2>
      {rutina.dias.length === 0 && (
        <p className="texto-suave rut-vacio">{t('Una rutina se forja día a día. Crea el primero.', 'A routine is forged day by day. Create the first one.')}</p>
      )}
      {rutina.dias.map((dia, i) => (
        <div key={dia.id} className="rut-dia">
          <button type="button" className="rut-dia-abrir" onClick={() => alAbrirDia(dia.id)}>
            <span className="dia-nombre">{dia.nombre || t('Día', 'Day')}</span>
            <TiraMinis ejercicios={dia.ejercicios} max={6} />
            <span className="texto-suave dia-meta">{resumenDeDia(estado, dia)}</span>
          </button>
          <Ordenar
            que={dia.nombre || t('este día', 'this day')}
            i={i}
            total={rutina.dias.length}
            alMover={(dir) => editarDias((dias) => mover(dias, i, dir))}
            alQuitar={() => quitarDia(i)}
          />
        </div>
      ))}
      <button type="button" className="btn rut-boton-ancho" onClick={anadirDia}>＋ {t('Añadir día', 'Add day')}</button>

      {rutina.dias.some((d) => d.ejercicios.length > 0) && !estado.sesionActiva && (
        <button type="button" className="btn btn-primario btn-grande rut-listo" onClick={alEntrenar}>
          {t('Ir a entrenar', 'Go train')}
        </button>
      )}
      <p className="texto-suave rut-autosave">{t('Los cambios se guardan solos.', 'Changes save themselves.')}</p>
      <button type="button" className="rut-borrar" onClick={() => setBorrando(true)}>{t('Borrar rutina', 'Delete routine')}</button>

      {borrando && (
        <Confirmar
          titulo={t('Borrar rutina', 'Delete routine')}
          aceptar={t('Borrar', 'Delete')}
          onAceptar={borrarRutina}
          onCerrar={() => setBorrando(false)}
        >
          <p>
            {t(
              `Se borrará «${rutina.nombre || 'esta rutina'}» con todos sus días. Los entrenos que ya has guardado no se tocan.`,
              `“${rutina.nombre || 'This routine'}” and all its days will be deleted. The workouts you already saved stay untouched.`
            )}
          </p>
        </Confirmar>
      )}
    </div>
  )
}
