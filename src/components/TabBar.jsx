import { IconoAjustes, IconoEntreno, IconoInicio, IconoProgreso, IconoRutinas } from './Iconos.jsx'
import { t } from '../i18n/idioma.js'

const TABS = [
  { id: 'home', Icono: IconoInicio, nombre: () => t('Inicio', 'Home') },
  { id: 'entreno', Icono: IconoEntreno, nombre: () => t('Entreno', 'Workout') },
  { id: 'rutinas', Icono: IconoRutinas, nombre: () => t('Rutinas', 'Routines') },
  { id: 'progreso', Icono: IconoProgreso, nombre: () => t('Progreso', 'Progress') },
  { id: 'ajustes', Icono: IconoAjustes, nombre: () => t('Ajustes', 'Settings') },
]

// entrenando: hay una sesión abierta; se marca para poder volver a ella.
export default function TabBar({ activa, entrenando, onCambiar }) {
  return (
    <nav className="tabbar" aria-label={t('Navegación principal', 'Main navigation')}>
      {TABS.map(({ id, Icono, nombre }) => {
        const conSesion = id === 'entreno' && entrenando
        return (
          <button
            key={id}
            type="button"
            className={activa === id ? 'tabbar-tab tabbar-tab-activa' : 'tabbar-tab'}
            onClick={() => onCambiar(id)}
            aria-current={activa === id ? 'page' : undefined}
            aria-label={conSesion ? t('Entreno, en curso', 'Workout, in progress') : undefined}
          >
            <span className="tabbar-icono" aria-hidden="true">
              <Icono />
              {conSesion && <span className="tabbar-punto" />}
            </span>
            <span>{nombre()}</span>
          </button>
        )
      })}
    </nav>
  )
}
