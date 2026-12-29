import { suplementoPorId } from '../../data/suplementos.js'
import { claveDia, sumarDias } from '../../engine/fechas.js'
import { nombreSuplemento } from '../../i18n/catalogo.js'
import { t } from '../../i18n/idioma.js'

// Seguimiento informativo, sin XP: lo mismo que la báscula.
export default function Suplementos({ estado, actualizarEstado }) {
  const { pauta = [], tomas = {} } = estado.suplementos || {}
  const tomados = pauta.map(suplementoPorId).filter(Boolean)
  if (tomados.length === 0) return null

  const hoy = claveDia()
  const deHoy = tomas[hoy] || []
  const semana = Array.from({ length: 7 }, (_, i) => {
    const dia = tomas[sumarDias(hoy, i - 6)] || []
    const n = tomados.filter((s) => dia.includes(s.id)).length
    return n === tomados.length ? 'todo' : n > 0 ? 'algo' : 'nada'
  })

  function alternar(id) {
    actualizarEstado((e) => {
      const lista = e.suplementos.tomas[hoy] || []
      const nueva = lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]
      return { ...e, suplementos: { ...e.suplementos, tomas: { ...e.suplementos.tomas, [hoy]: nueva } } }
    })
  }

  return (
    <>
      <h2 className="titulo-seccion">{t('Suplementos', 'Supplements')}</h2>
      <section className="panel">
        <div className="supl-chips">
          {tomados.map((s) => {
            const tomado = deHoy.includes(s.id)
            return (
              <button key={s.id} type="button" className={tomado ? 'chip chip-activo' : 'chip'} aria-pressed={tomado} onClick={() => alternar(s.id)}>
                {tomado ? '✓' : s.icono} {nombreSuplemento(s).split(' (')[0]}
              </button>
            )
          })}
        </div>
        <p className="texto-suave supl-semana">
          {t('Últimos 7 días', 'Last 7 days')}{' '}
          {semana.map((d, i) => <span key={i} className={`supl-punto supl-punto-${d}`} aria-hidden="true" />)}
        </p>
      </section>
    </>
  )
}
