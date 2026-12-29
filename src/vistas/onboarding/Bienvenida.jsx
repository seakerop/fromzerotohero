import { useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import ElegirCopia from '../../components/ElegirCopia.jsx'
import { IconoCopia, IconoEntreno, IconoSubir } from '../../components/Iconos.jsx'
import Instalar from '../../components/Instalar.jsx'
import Opciones from '../../components/Opciones.jsx'
import { aplicarCopia } from '../../db/copia.js'
import { idioma, IDIOMAS, t } from '../../i18n/idioma.js'
import { sistema, usePwa } from '../../pwa.js'

const PUNTOS = [
  [IconoEntreno, () => t('Apuntas tus entrenos y sabes cuándo subir peso.', 'You log your workouts and know when to add weight.')],
  [IconoSubir, () => t('Entrenar, caminar y apuntar dan XP. La báscula, nunca.', 'Training, walking and logging earn XP. The scale never does.')],
  [IconoCopia, () => t('Todo se queda en tu móvil, sin cuenta, y funciona sin cobertura.', 'Everything stays on your phone, with no account, and it works offline.')],
]

// En el iPhone la app instalada no ve lo que se apunta en Safari: hay que
// decirlo antes de que nadie cree nada aquí.
function AvisoInstalar() {
  const [abierto, setAbierto] = useState(false)
  const { instalada } = usePwa()
  const so = sistema()
  if (instalada || so === 'ordenador') return null
  return (
    <div className="aviso onb-instalar">
      <p>
        {so === 'ios'
          ? t(
              'Instálala antes de empezar: en el iPhone, la app instalada no ve lo que apuntes aquí.',
              'Install it before you start: on iPhone, the installed app cannot see what you log here.'
            )
          : t('Instálala y la tendrás como una app más, también sin cobertura.', 'Install it and it works like any other app, even without signal.')}
      </p>
      <button type="button" className="btn" onClick={() => setAbierto(true)}>{t('Cómo se instala', 'How to install it')}</button>
      {abierto && <Instalar onCerrar={() => setAbierto(false)} />}
    </div>
  )
}

export default function Bienvenida({ alEmpezar, alUsarCopia, alCambiarIdioma, avisar }) {
  async function usar(copia) {
    try {
      alUsarCopia(await aplicarCopia(copia))
    } catch (error) {
      console.error(error)
      avisar(t('No se ha podido recuperar la copia', 'The backup could not be restored'), 'error')
    }
  }

  return (
    <div className="onb onb-bienvenida">
      <Opciones etiqueta="Idioma · Language" opciones={IDIOMAS} valor={idioma()} onCambiar={alCambiarIdioma} />
      <div className="onb-arbol"><Avatar dias={420} tam={180} /></div>
      <h1>FromZeroToHero</h1>
      <p className="onb-lema">{t('Tu progreso en el gimnasio, contado como una aventura.', 'Your progress at the gym, told as an adventure.')}</p>
      <ul className="onb-puntos">
        {PUNTOS.map(([Icono, texto]) => <li key={texto()}><Icono tam={22} /><span>{texto()}</span></li>)}
      </ul>
      <AvisoInstalar />
      <div className="onb-pie onb-pie-columna">
        <button type="button" className="btn btn-primario btn-grande" onClick={alEmpezar}>{t('Empezar', 'Start')}</button>
        <ElegirCopia className="btn btn-fantasma" alElegir={usar} avisar={avisar}>{t('Ya tengo una copia', 'I already have a backup')}</ElegirCopia>
      </div>
    </div>
  )
}
