import { useEffect, useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import BarraXP from '../../components/BarraXP.jsx'
import Cifras from '../../components/Cifras.jsx'
import ModalGesta from '../../components/ModalGesta.jsx'
import { claveDia } from '../../engine/fechas.js'
import { diasCamino, nivelDesdeXp, semanaEnCurso } from '../../engine/motor.js'
import { MOTIVOS, XP_TABLA } from '../../engine/xp.js'
import { descLogro, lemaEtapa, momentoTexto, nombreEtapa, nombreEtapaArbol, nombreLogro } from '../../i18n/catalogo.js'
import { contar, fmtDuracion, fmtNum, fmtVolumen, textoNivel, textoRecord, unir } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

// De dónde sale el XP: [[cantidad, de qué], …]. El motor suma los récords al
// de la sesión; aquí se separan para que se entienda.
function desglosar(resultados) {
  const suma = (lista, fn) => lista.reduce((n, r) => n + fn(r), 0)
  const de = (tipo) => resultados.filter((r) => r.tipo === tipo)
  const porMotivo = (motivo) => suma(de('xp').filter((r) => r.motivo === motivo), (r) => r.cantidad)
  const records = de('pr').length
  const xpRecords = Math.min(records, XP_TABLA.maxPrsConXpSesion) * XP_TABLA.pr
  return [
    [porMotivo(MOTIVOS.SESION) - xpRecords, t('por la sesión', 'for the session')],
    [xpRecords, records === 1 ? t('por un récord', 'for a record') : t('por récords', 'for records')],
    [porMotivo(MOTIVOS.SEMANA_PERFECTA), t('por la semana perfecta', 'for the perfect week')],
    [suma(de('logro'), (r) => r.logro.xp), t('por logros', 'for achievements')],
  ].filter(([cantidad]) => cantidad > 0)
}

function enPalabras(r, ejercicios) {
  switch (r.tipo) {
    case 'pr': {
      const { nombre, detalle } = textoRecord(r, ejercicios)
      return ['🏆', t(`Récord en ${nombre}: ${detalle}`, `Record on ${nombre}: ${detalle}`)]
    }
    case 'logro':
      return [r.logro.icono, nombreLogro(r.logro), descLogro(r.logro)]
    case 'nivel':
      return ['👑', `${t('Nivel', 'Level')} ${r.nivel} · ${nombreEtapa(r.etapa)}`, lemaEtapa(r.etapa)]
    case 'racha':
      return ['🔥', t(`Racha: ${r.dias} ${r.dias === 1 ? 'entreno cumplido' : 'entrenos cumplidos'}`, `Streak: ${r.dias} ${r.dias === 1 ? 'workout' : 'workouts'}`)]
    case 'arbol':
      return ['🌳', t(`Tu árbol ha crecido: ${nombreEtapaArbol(r.etapa)}`, `Your tree has grown: ${nombreEtapaArbol(r.etapa)}`)]
    default:
      return ['🌿', momentoTexto(r.momento).mensaje]
  }
}

// La barra se mueve a la vista: de donde estaba el nivel a donde lo deja el
// entreno. Si has subido, empieza de cero en el nuevo.
function AvanceNivel({ xp, ganado }) {
  const antes = nivelDesdeXp(xp - ganado)
  const ahora = nivelDesdeXp(xp)
  const [progreso, setProgreso] = useState(antes.nivel === ahora.nivel ? antes.progreso : 0)
  useEffect(() => {
    const espera = setTimeout(() => setProgreso(ahora.progreso), 450)
    return () => clearTimeout(espera)
  }, [ahora.progreso])
  return (
    <div className="res-nivel">
      <p>{nombreEtapa(ahora.etapa)} · {textoNivel(ahora)}</p>
      <BarraXP progreso={progreso} etiqueta={`${fmtNum(ahora.xpEnNivel)} / ${fmtNum(ahora.xpParaSubir)} XP`} />
    </div>
  )
}

export default function Resumen({ estado, resumen, alSalir, avisar }) {
  const [gesta, setGesta] = useState(false)
  const { nombreDia, duracionSeg, hechas, volumenKg, repeticiones, kilosDeMas, resultados } = resumen
  const semana = semanaEnCurso(estado, claveDia())
  const xp = desglosar(resultados)
  const ganado = xp.reduce((n, [cantidad]) => n + cantidad, 0)
  const contables = resultados.filter((r) => r.tipo !== 'xp')

  const cifras = [
    [fmtNum(hechas), hechas === 1 ? t('serie', 'set') : t('series', 'sets')],
    volumenKg > 0 ? [fmtVolumen(volumenKg), t('movidos', 'moved')] : repeticiones > 0 && [fmtNum(repeticiones), t('repeticiones', 'reps')],
    duracionSeg > 0 && [fmtDuracion(duracionSeg), t('de entreno', 'of training')],
  ].filter(Boolean)

  return (
    <div className="vista res">
      <Avatar dias={diasCamino(estado)} tam={118} />
      <h1 className="res-titulo">{t('Entreno guardado', 'Workout saved')}</h1>
      <p className="texto-suave">{nombreDia}</p>
      {ganado > 0
        ? <p className="res-xp">+{ganado} XP</p>
        : <p className="texto-suave res-tope">{t('Hoy ya habías sumado el XP de dos entrenos.', 'You had already earned the XP of two workouts today.')}</p>}
      {xp.length > 1 && (
        <p className="texto-suave res-desglose">{unir(xp.map(([cantidad, deQue]) => `${cantidad} ${deQue}`))}</p>
      )}
      <AvanceNivel xp={estado.progreso.xp} ganado={ganado} />

      <Cifras datos={cifras} />
      {kilosDeMas && (
        <p className="res-mas">
          {t(
            `${fmtNum(kilosDeMas)} kg más que la última vez que hiciste este día.`,
            `${fmtNum(kilosDeMas)} kg more than the last time you did this day.`
          )}
        </p>
      )}

      <ul className="res-lista">
        {contables.map((r, i) => {
          const [icono, texto, detalle] = enPalabras(r, estado.ejercicios)
          return (
            <li key={i} className={r.tipo === 'racha' ? undefined : 'res-destacado'}>
              <span aria-hidden="true">{icono}</span>
              <span>
                {texto}
                {detalle && <small className="texto-suave">{detalle}</small>}
              </span>
            </li>
          )
        })}
      </ul>

      {semana.planificados > 0 && (
        <p className="texto-suave">
          {semana.cumplida ? t('Semana cumplida', 'Week done') : t('Esta semana', 'This week')}:{' '}
          {semana.hechos} {t('de', 'of')} {contar(semana.planificados, t('entreno', 'workout'), t('entrenos', 'workouts'))}.
        </p>
      )}

      <button type="button" className="btn btn-primario btn-grande" onClick={alSalir}>
        {t('Volver a Inicio', 'Back to Home')}
      </button>
      <button type="button" className="btn btn-fantasma rut-boton-ancho" onClick={() => setGesta(true)}>
        {t('Compartir mi semana', 'Share my week')}
      </button>
      {gesta && <ModalGesta estado={estado} avisar={avisar} onCerrar={() => setGesta(false)} />}
    </div>
  )
}
