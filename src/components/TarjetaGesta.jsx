import { forwardRef } from 'react'
import Avatar from './Avatar.jsx'
import { claveDia, formatearFecha } from '../engine/fechas.js'
import { calcularRacha, diasCamino, etapaArbol, nivelDesdeXp, semanaEnCurso } from '../engine/motor.js'
import { entregar } from '../entregar.js'
import { nombreEtapa, nombreEtapaArbol } from '../i18n/catalogo.js'
import { contar, fmtNum, letrasSemana, textoNivel } from '../i18n/formato.js'
import { t } from '../i18n/idioma.js'

// La Tarjeta de Gesta: tu semana como imagen para el pacto de hermanos.
// TODO en atributos SVG (nada de clases CSS): la tarjeta se serializa y se
// rasteriza a PNG, y ahí las hojas de estilo del documento no viajan.
// Tono sobrio: hechos de la semana, sin confeti.

const FUENTE = "-apple-system, 'Segoe UI', Roboto, sans-serif"
const TITULO = "Georgia, 'Times New Roman', serif"
const ORO = '#d9a441'
const ORO_CLARO = '#f0c86e'
const TEXTO = '#e8e4d8'
const SUAVE = '#9aa0b5'

function datosGesta(estado) {
  const hoy = claveDia()
  const semana = semanaEnCurso(estado, hoy)
  const [lunes, domingo] = [semana.dias[0].fecha, semana.dias[6].fecha]
  const deEstaSemana = (x) => x.fecha >= lunes && x.fecha <= domingo
  const dias = diasCamino(estado)
  return {
    semana,
    lunes,
    domingo,
    dias,
    nivel: nivelDesdeXp(estado.progreso.xp),
    arbol: etapaArbol(dias),
    racha: calcularRacha(estado, hoy),
    records: estado.sesiones.filter(deEstaSemana).reduce((n, s) => n + (s.prs ? s.prs.length : 0), 0),
    xp: estado.progreso.xpLog.filter(deEstaSemana).reduce((n, x) => n + x.cantidad, 0),
  }
}

function titular({ hechos, planificados, cumplida }) {
  if (cumplida) return t(`Semana cumplida: ${hechos} de ${planificados}`, `Week complete: ${hechos} of ${planificados}`)
  const entrenos = (n) => contar(n, t('entreno', 'workout'), t('entrenos', 'workouts'))
  if (planificados > 0) return t(`${hechos} de ${entrenos(planificados)} esta semana`, `${hechos} of ${entrenos(planificados)} this week`)
  return t(`${entrenos(hechos)} esta semana`, `${entrenos(hechos)} this week`)
}

function Texto({ x = 270, y, tam, peso = 400, color = TEXTO, fuente = FUENTE, children, ...resto }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontFamily={fuente} fontSize={tam} fontWeight={peso} fill={color} {...resto}>
      {children}
    </text>
  )
}

const TarjetaGesta = forwardRef(function TarjetaGesta({ estado }, ref) {
  const { semana, lunes, domingo, dias, nivel, arbol, racha, records, xp } = datosGesta(estado)
  const letras = letrasSemana()
  const pacto = estado.pacto && estado.pacto.nombre
  const cifras = [
    [fmtNum(racha), t('de racha', 'streak')],
    [fmtNum(records), records === 1 ? t('récord', 'record') : t('récords', 'records')],
    [`+${fmtNum(xp)}`, 'XP'],
  ]

  return (
    <svg
      ref={ref}
      viewBox="0 0 540 675"
      width="100%"
      role="img"
      aria-label={t('Tu tarjeta de gesta semanal', 'Your weekly feat card')}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="0" y="0" width="540" height="675" fill="#0c0e13" />
      <rect x="14" y="14" width="512" height="647" rx="20" fill="none" stroke={ORO} strokeOpacity="0.45" strokeWidth="1.5" />

      <Texto y={52} tam={14} peso={700} color={ORO} letterSpacing="3">FROMZEROTOHERO</Texto>
      <Texto y={96} tam={36} peso={700} fuente={TITULO}>{estado.perfil.apodo}</Texto>
      <Texto y={123} tam={16} peso={700} color={ORO_CLARO}>{nombreEtapa(nivel.etapa)} · {textoNivel(nivel)}</Texto>

      <g transform="translate(155, 134) scale(1.92)">
        <Avatar dias={dias} tam={120} />
      </g>
      <Texto y={390} tam={15} color={SUAVE}>
        {nombreEtapaArbol(arbol)} · {t(`día ${dias} del camino`, `day ${dias} of the path`)}
      </Texto>

      <Texto y={432} tam={22} peso={700} fuente={TITULO}>{titular(semana)}</Texto>
      {semana.dias.map((dia, i) => {
        const cx = 90 + i * 60
        return (
          <g key={dia.fecha}>
            <circle
              cx={cx}
              cy={478}
              r="20"
              fill={dia.hecho ? ORO : 'none'}
              stroke={dia.hecho ? ORO : dia.planificado ? '#5a6180' : '#242a3a'}
              strokeWidth="1.6"
            />
            <Texto x={cx} y={483} tam={14} peso={700} color={dia.hecho ? '#191204' : dia.planificado ? TEXTO : '#5a6180'}>
              {letras[i]}
            </Texto>
          </g>
        )
      })}

      {cifras.map(([cifra, deQue], i) => (
        <g key={deQue}>
          <Texto x={110 + i * 160} y={552} tam={28} peso={800} color={ORO_CLARO}>{cifra}</Texto>
          <Texto x={110 + i * 160} y={573} tam={13.5} color={SUAVE}>{deQue}</Texto>
        </g>
      ))}

      {pacto && <Texto y={612} tam={16} peso={700}>{t('Pacto con', 'Pact with')} {pacto}</Texto>}
      <Texto y={pacto ? 638 : 626} tam={13} color={SUAVE}>{formatearFecha(lunes)} – {formatearFecha(domingo)}</Texto>
    </svg>
  )
})

export default TarjetaGesta

// La tarjeta como PNG de 1080×1350.
async function pintarPng(svgNode) {
  const svg = new XMLSerializer().serializeToString(svgNode)
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const imagen = new Image()
    await new Promise((bien, mal) => {
      imagen.onload = bien
      imagen.onerror = mal
      imagen.src = url
    })
    const lienzo = document.createElement('canvas')
    lienzo.width = 1080
    lienzo.height = 1350
    lienzo.getContext('2d').drawImage(imagen, 0, 0, 1080, 1350)
    return await new Promise((bien, mal) => {
      lienzo.toBlob((blob) => (blob ? bien(blob) : mal(new Error('sin imagen'))), 'image/png')
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

// La manda con la hoja de compartir del sistema o, si no hay, la descarga.
export async function compartirTarjeta(svgNode, avisar) {
  try {
    const png = await pintarPng(svgNode)
    const fichero = new File([png], `gesta-${claveDia()}.png`, { type: 'image/png' })
    const resultado = await entregar(fichero, { titulo: t('Mi semana', 'My week') })
    if (resultado === 'descargada') avisar(t('Imagen descargada, lista para mandar', 'Image downloaded, ready to send'))
    if (resultado === 'pendiente') avisar(t('Pulsa «Compartir» otra vez', 'Tap “Share” again'))
  } catch (error) {
    console.error(error)
    avisar(t('No se ha podido crear la imagen', 'The image could not be created'), 'error')
  }
}
