import { cifrasDeSesion } from '../../engine/historial.js'
import { contar, fmtDuracion, fmtVolumen, unir } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

// Un entreno guardado en una línea: «15 series · 2.653 kg · 52 min · 1 récord».
export function textoDeSesion(sesion) {
  const { series, kg } = cifrasDeSesion(sesion)
  const records = (sesion.prs || []).length
  return unir([
    contar(series, t('serie', 'set'), t('series', 'sets')),
    kg > 0 && fmtVolumen(kg),
    sesion.duracionSeg > 0 && fmtDuracion(sesion.duracionSeg),
    records > 0 && contar(records, t('récord', 'record'), t('récords', 'records')),
  ])
}
