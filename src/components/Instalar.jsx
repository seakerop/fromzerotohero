import Modal from './Modal.jsx'
import { instalar, sistema, usePwa } from '../pwa.js'
import { t } from '../i18n/idioma.js'

const PASOS = {
  ios: () => t(
    ['Abre esta página en Safari.', 'Toca el botón Compartir (el cuadrado con la flecha hacia arriba).', 'Elige «Añadir a pantalla de inicio» y confirma.'],
    ['Open this page in Safari.', 'Tap the Share button (the square with an upward arrow).', 'Choose “Add to Home Screen” and confirm.']
  ),
  android: () => t(
    ['Abre esta página en Chrome.', 'Toca el menú de los tres puntos.', 'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».'],
    ['Open this page in Chrome.', 'Tap the three-dot menu.', 'Choose “Install app” or “Add to Home screen”.']
  ),
  ordenador: () => t(
    ['Abre esta página en Chrome o Edge.', 'Pulsa el icono de instalar que sale en la barra de direcciones.'],
    ['Open this page in Chrome or Edge.', 'Click the install icon in the address bar.']
  ),
}

// Cómo tenerla como una app más. Donde el navegador lo permite, en un botón.
export default function Instalar({ onCerrar }) {
  const { instalable } = usePwa()
  const so = sistema()
  return (
    <Modal
      titulo={t('Instalar la app', 'Install the app')}
      abierto
      onCerrar={onCerrar}
      pie={instalable && (
        <button type="button" className="btn btn-primario" onClick={() => instalar().then(onCerrar)}>
          {t('Instalar', 'Install')}
        </button>
      )}
    >
      <p>
        {t(
          'Así se abre como cualquier otra app, a pantalla completa y sin cobertura.',
          'That way it opens like any other app, full screen and without signal.'
        )}
      </p>
      {!instalable && <ol className="pasos-lista">{PASOS[so]().map((paso) => <li key={paso}>{paso}</li>)}</ol>}
      {so === 'ios' && (
        <p className="aviso">
          {t(
            'En el iPhone, la app instalada empieza vacía: no ve lo que hayas apuntado en Safari. Si ya tienes datos aquí, guarda antes una copia en Ajustes y ábrela desde la app instalada.',
            'On iPhone, the installed app starts empty: it cannot see what you logged in Safari. If you already have data here, save a backup in Settings first and open it from the installed app.'
          )}
        </p>
      )}
    </Modal>
  )
}
