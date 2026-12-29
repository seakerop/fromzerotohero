import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { claveDia } from '../../engine/fechas.js'
import { t } from '../../i18n/idioma.js'

export default function Pacto({ estado, actualizarEstado, avisar, onCerrar }) {
  const [nombre, setNombre] = useState('')
  const { pacto } = estado

  function sellar(ev) {
    ev.preventDefault()
    const limpio = nombre.trim()
    if (!limpio) return
    actualizarEstado((e) => ({ ...e, pacto: { nombre: limpio, selladoEl: claveDia() } }))
    setNombre('')
  }

  function deshacer() {
    actualizarEstado((e) => ({ ...e, pacto: null }))
    avisar(t('Pacto deshecho', 'Pact undone'), 'info', {
      texto: t('Deshacer', 'Undo'),
      alPulsar: () => actualizarEstado((e) => ({ ...e, pacto })),
    })
    onCerrar()
  }

  return (
    <Modal titulo={t('El pacto', 'The Pact')} abierto onCerrar={onCerrar}>
      {pacto && pacto.nombre ? (
        <>
          <p>{t('Pacto sellado con', 'Pact sealed with')} <strong>{pacto.nombre}</strong>.</p>
          <p className="texto-suave nota">
            {t(
              'Cada domingo podrás mandarle tu semana en una imagen, por donde queráis. Solo sale lo que tú envíes.',
              'Every Sunday you can send them your week as an image, through whatever app you like. Only what you send goes out.'
            )}
          </p>
          <button type="button" className="btn btn-fantasma rut-boton-ancho" onClick={deshacer}>{t('Deshacer el pacto', 'Undo the Pact')}</button>
        </>
      ) : (
        <form className="aju-form" onSubmit={sellar}>
          <p className="texto-suave">
            {t(
              'Dos que se levantan a la vez llegan más lejos. Elige con quién: cada domingo podréis mandaros vuestra semana en una imagen. Solo sale lo que tú envíes.',
              'Two who rise together go further. Choose who with: every Sunday you can send each other your week as an image. Only what you send goes out.'
            )}
          </p>
          <input
            className="input"
            type="text"
            maxLength={20}
            autoComplete="off"
            enterKeyHint="done"
            placeholder={t('Su nombre', 'Their name')}
            aria-label={t('Con quién haces el pacto', 'Who you make the pact with')}
            value={nombre}
            onChange={(ev) => setNombre(ev.target.value)}
          />
          <button type="submit" className="btn btn-primario btn-grande" disabled={!nombre.trim()}>{t('Sellar el pacto', 'Seal the Pact')}</button>
        </form>
      )}
    </Modal>
  )
}
