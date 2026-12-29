import Avatar from '../../components/Avatar.jsx'
import { IconoCalendario, IconoEntreno, IconoPasos } from '../../components/Iconos.jsx'
import StatBarra from '../../components/StatBarra.jsx'
import { etapaDeNivel } from '../../data/etapas.js'
import { statsIniciales } from '../../engine/stats.js'
import { nombreEtapa } from '../../i18n/catalogo.js'
import { t } from '../../i18n/idioma.js'

export default function Revelacion({ perfil, alEmpezar }) {
  const { apodo, experiencia, pasosDia, diasEjercicioSemana } = perfil
  const stats = statsIniciales({ perfil: { experiencia }, baseline: { pasosDia, diasEjercicioSemana } })
  return (
    <div className="onb onb-revelacion">
      <Avatar dias={0} tam={170} />
      <h1>{apodo}</h1>
      <p className="onb-etapa">{nombreEtapa(etapaDeNivel(1))} · {t('Nivel', 'Level')} 1</p>
      <p className="texto-suave">
        {t(
          'Hoy plantas tu árbol. Crecerá cada día que entrenes, camines o apuntes algo, y nunca encogerá.',
          'Today you plant your tree. It will grow every day you train, walk or log something, and it will never shrink.'
        )}
      </p>
      <section className="panel onb-stats">
        <StatBarra nombre={t('Fuerza', 'Strength')} Icono={IconoEntreno} tono="forja" valor={stats.fuerza} />
        <StatBarra nombre={t('Resistencia', 'Endurance')} Icono={IconoPasos} tono="bosque" valor={stats.resistencia} />
        <StatBarra nombre={t('Constancia', 'Consistency')} Icono={IconoCalendario} tono="acero" valor={stats.constancia} />
      </section>
      <div className="onb-pie">
        <button type="button" className="btn btn-primario btn-grande" onClick={alEmpezar}>{t('Empezar el viaje', 'Begin the journey')}</button>
      </div>
    </div>
  )
}
