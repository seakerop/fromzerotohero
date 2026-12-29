import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { SUPLEMENTOS } from '../../data/suplementos.js'
import { avisoSuplementos, nombreSuplemento, suplementoTexto } from '../../i18n/catalogo.js'
import { t } from '../../i18n/idioma.js'

function Evidencia({ de }) {
  return de === 'fuerte'
    ? <span className="supl-evid supl-evid-fuerte">{t('evidencia fuerte', 'strong evidence')}</span>
    : <span className="supl-evid">{t('evidencia moderada', 'moderate evidence')}</span>
}

function Ficha({ suplemento, onCerrar }) {
  const { que, dosis, cuando, ojo } = suplementoTexto(suplemento)
  return (
    <Modal titulo={`${suplemento.icono} ${nombreSuplemento(suplemento)}`} abierto onCerrar={onCerrar}>
      <div className="supl-ficha">
        <Evidencia de={suplemento.evidencia} />
        <p>{que}</p>
        <p><strong>{t('Dosis', 'Dose')}.</strong> {dosis}</p>
        <p><strong>{t('Cuándo', 'When')}.</strong> {cuando}</p>
        <p><strong>{t('Ojo', 'Watch out')}.</strong> {ojo}</p>
        <p className="texto-suave nota">{avisoSuplementos()}</p>
      </div>
    </Modal>
  )
}

export default function MisSuplementos({ estado, actualizarEstado, onCerrar }) {
  const [ficha, setFicha] = useState(null)
  const { pauta = [] } = estado.suplementos || {}

  function alternar(id) {
    actualizarEstado((e) => {
      const { pauta: antes = [], tomas = {} } = e.suplementos || {}
      const nueva = antes.includes(id) ? antes.filter((x) => x !== id) : [...antes, id]
      return { ...e, suplementos: { pauta: nueva, tomas } }
    })
  }

  return (
    <Modal titulo={t('Suplementos', 'Supplements')} abierto onCerrar={onCerrar}>
      <p className="texto-suave">
        {t(
          'Marca los que tomas y podrás apuntarlos cada día en Inicio. No dan XP: es información tuya.',
          'Tick the ones you take and you can log them each day on Home. They earn no XP: it is your own information.'
        )}
      </p>
      <ul className="supl-lista">
        {SUPLEMENTOS.map((s) => {
          const lo = pauta.includes(s.id)
          return (
            <li key={s.id}>
              <button type="button" className="supl-nombre" onClick={() => setFicha(s)}>
                <span aria-hidden="true">{s.icono}</span>
                <span>
                  {nombreSuplemento(s)}
                  <Evidencia de={s.evidencia} />
                </span>
              </button>
              <button type="button" className={lo ? 'chip chip-activo' : 'chip'} aria-pressed={lo} onClick={() => alternar(s.id)}>
                {lo && '✓ '}{t('Lo tomo', 'I take it')}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="texto-suave nota">{avisoSuplementos()}</p>
      {ficha && <Ficha suplemento={ficha} onCerrar={() => setFicha(null)} />}
    </Modal>
  )
}
