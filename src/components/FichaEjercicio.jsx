import Modal from './Modal.jsx'
import { fichaDe, nombreEjercicio, nombreGrupo } from '../i18n/catalogo.js'
import { nombreMedida } from '../i18n/formato.js'
import { t } from '../i18n/idioma.js'

// Ficha de técnica de un ejercicio: dibujo, músculos, claves y error típico.
export default function FichaEjercicio({ ejercicio, onCerrar }) {
  const ficha = fichaDe(ejercicio.id)

  return (
    <Modal titulo={nombreEjercicio(ejercicio)} abierto onCerrar={onCerrar}>
      <div className="fej">
        <p className="texto-suave fej-meta">
          {nombreGrupo(ejercicio.grupo)} · {nombreMedida(ejercicio.medida)}
        </p>
        {ficha ? (
          <>
            <img
              className="fej-dibujo"
              src={`img/ejercicios/${ejercicio.id}.webp`}
              alt=""
              onError={(e) => { e.currentTarget.style.display = 'none' }}
            />
            <p className="fej-musculos"><strong className="oro">{t('Trabaja:', 'Works:')}</strong> {ficha.musculos}</p>
            <ul className="fej-claves">
              {ficha.claves.map((clave) => <li key={clave}>{clave}</li>)}
            </ul>
            <p className="fej-error"><strong>{t('Ojo:', 'Watch out:')}</strong> {ficha.error}</p>
          </>
        ) : (
          <p>{t('Ejercicio forjado por ti: tú marcas la técnica.', 'An exercise forged by you: you set the technique.')}</p>
        )}
        <p className="texto-suave fej-nota">
          {t(
            'Guías generales: no sustituyen a un entrenador. Ante dolor (que no sean agujetas), para y consulta.',
            'General guidance: no substitute for a coach. If something hurts (beyond soreness), stop and get checked.'
          )}
        </p>
      </div>
    </Modal>
  )
}
