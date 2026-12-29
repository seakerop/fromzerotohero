import { useState } from 'react'
import { t } from '../i18n/idioma.js'
import Cuerpo from './progreso/Cuerpo.jsx'
import Diario from './progreso/Diario.jsx'
import Fuerza from './progreso/Fuerza.jsx'
import Logros from './progreso/Logros.jsx'
import Metas from './progreso/Metas.jsx'

const PESTANAS = [
  { id: 'fuerza', nombre: () => t('Fuerza', 'Strength'), Contenido: Fuerza },
  { id: 'diario', nombre: () => t('Diario', 'Journal'), Contenido: Diario },
  { id: 'cuerpo', nombre: () => t('Cuerpo', 'Body'), Contenido: Cuerpo },
  { id: 'metas', nombre: () => t('Metas', 'Goals'), Contenido: Metas },
  { id: 'logros', nombre: () => t('Logros', 'Feats'), Contenido: Logros },
]

export default function Progreso({ estado, actualizarEstado, aplicarEvento, avisar, irA, extra }) {
  const [activa, setActiva] = useState((extra && extra.ver) || 'fuerza')
  const { Contenido } = PESTANAS.find((p) => p.id === activa)

  return (
    <div className="vista">
      <h1 className="vista-titulo">{t('Progreso', 'Progress')}</h1>
      <div className="tabs" role="tablist" aria-label={t('Secciones de progreso', 'Progress sections')}>
        {PESTANAS.map(({ id, nombre }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activa === id}
            className={activa === id ? 'tab tab-activa' : 'tab'}
            onClick={() => setActiva(id)}
          >
            {nombre()}
          </button>
        ))}
      </div>
      <Contenido estado={estado} actualizarEstado={actualizarEstado} aplicarEvento={aplicarEvento} avisar={avisar} irA={irA} />
    </div>
  )
}
