import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import FormEjercicio from '../../components/FormEjercicio.jsx'
import SelectorEjercicios from '../../components/SelectorEjercicios.jsx'
import Volver from '../../components/Volver.jsx'
import { crearEjercicio, usoDeEjercicio } from '../../engine/biblioteca.js'
import { reponer } from '../../engine/rutinas.js'
import { t } from '../../i18n/idioma.js'

export default function Biblioteca({ estado, actualizarEstado, avisar, alVolver }) {
  const [creando, setCreando] = useState(false)

  function crear(datos) {
    const { estado: nuevo, ejercicio } = crearEjercicio(estado, datos)
    actualizarEstado((e) => ({ ...e, ejercicios: nuevo.ejercicios }))
    setCreando(false)
    avisar(t(`«${ejercicio.nombre}» ya está en tu biblioteca`, `“${ejercicio.nombre}” is now in your library`))
  }

  function borrar(ejercicio) {
    const motivo = {
      sesion: t('Lo estás usando en la sesión en curso.', 'You are using it in the current session.'),
      rutina: t('Está en una rutina: quítalo de ella antes.', 'It is in a routine: remove it from there first.'),
      meta: t('Tienes una meta con él: bórrala antes.', 'You have a goal with it: delete the goal first.'),
      historial: t('Tiene entrenos apuntados: se queda para no perder tus gráficas.', 'It has logged workouts: it stays so your charts are not lost.'),
    }[usoDeEjercicio(estado, ejercicio.id)]
    if (motivo) {
      avisar(motivo)
      return
    }
    actualizarEstado((e) => ({ ...e, ejercicios: e.ejercicios.filter((x) => x.id !== ejercicio.id) }))
    avisar(t(`«${ejercicio.nombre}» borrado`, `“${ejercicio.nombre}” deleted`), 'info', {
      texto: t('Deshacer', 'Undo'),
      alPulsar: () => actualizarEstado((e) => ({ ...e, ejercicios: reponer(e.ejercicios, e.ejercicios.length, ejercicio) })),
    })
  }

  return (
    <div className="vista">
      <Volver a={t('Rutinas', 'Routines')} alPulsar={alVolver} />
      <h1 className="vista-titulo">{t('Biblioteca', 'Library')}</h1>
      <p className="texto-suave vista-intro">
        {t(
          `Tu arsenal: ${estado.ejercicios.length} ejercicios. Los que llevan ✦ los has forjado tú.`,
          `Your arsenal: ${estado.ejercicios.length} exercises. The ones marked ✦ you forged yourself.`
        )}
      </p>
      <button type="button" className="btn rut-boton-ancho" onClick={() => setCreando(true)}>
        ＋ {t('Crear ejercicio propio', 'Create your own exercise')}
      </button>
      <SelectorEjercicios estado={estado} alBorrar={borrar} />
      {creando && (
        <Modal titulo={t('Nuevo ejercicio', 'New exercise')} abierto conservar onCerrar={() => setCreando(false)}>
          <FormEjercicio ejercicios={estado.ejercicios} alCrear={crear} />
        </Modal>
      )}
    </div>
  )
}
