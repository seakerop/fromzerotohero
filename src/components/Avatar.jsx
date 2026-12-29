import { etapaArbol } from '../data/arbol.js'
import { nombreEtapaArbol } from '../i18n/catalogo.js'
import { t } from '../i18n/idioma.js'

// El Árbol del Héroe — estilo "orgánico silueta" (dirección C, elegida por el
// usuario) + ESTACIONES REALES: el mes del calendario viste al árbol
// (primavera en flor, verano pleno, otoño ámbar con hojas cayendo, invierno
// con nieve SOBRE la copa — nunca ramas peladas). El crecimiento no cambia:
// lo mueven los días de acción; la estación solo cambia el vestido.
// La copa se construye por lóbulos fundidos en una silueta (capas monocolor).
// 46 momentos señalables + tamaño continuo. Nunca se marchita ni retrocede.

const TRONCO = '#6d5334'
const ORO = '#d9a441'
const ORO_CLARO = '#f0c86e'
const SEMILLA = '#b8905a'
const RAIZ = '#d8cdb8'
const LUCERO = '#e8e2cf'
const NIEVE = '#eef3f8'

const SUELO_Y = 82

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1)
const madura = (d, dia0, dur) => clamp((d - dia0) / dur, 0, 1)

function mezcla(hexA, hexB, t) {
  const a = [1, 3, 5].map((i) => parseInt(hexA.slice(i, i + 2), 16))
  const b = [1, 3, 5].map((i) => parseInt(hexB.slice(i, i + 2), 16))
  return `#${a.map((x, i) => Math.round(lerp(x, b[i], t)).toString(16).padStart(2, '0')).join('')}`
}

export function estacionDeMes(mes) {
  if (mes >= 3 && mes <= 5) return 'primavera'
  if (mes >= 6 && mes <= 8) return 'verano'
  if (mes >= 9 && mes <= 11) return 'otono'
  return 'invierno'
}

// Paleta de copa por estación: [oscuro, medio, claro, brillo] + cielo.
const PALETAS = {
  primavera: { osc: '#35652c', med: '#4f9247', cla: '#6cb457', bri: '#8fd276', cielo: '#1c2635' },
  verano: { osc: '#31572b', med: '#457a39', cla: '#5f9c4b', bri: '#7fbd66', cielo: '#1b2233' },
  otono: { osc: '#7d4a1e', med: '#b06a2c', cla: '#cf8b3a', bri: '#e2a94e', cielo: '#231e2c' },
  invierno: { osc: '#2b4232', med: '#3d5a44', cla: '#4e7257', bri: '#5f8a68', cielo: '#171f2e' },
}

// Cada momento lleva su susurro: un mensaje SOBRIO que constata el hecho.
// Tono acordado: siempre positivo y de avance, sin culpabilizar jamás y sin
// dopamina fácil — nada de hipérboles ni exclamaciones infladas; el hecho
// real es la recompensa.
export const MOMENTOS_ARBOL = [
  { dia: 0, etiqueta: 'La semilla', mensaje: 'Tu semilla está plantada.' },
  { dia: 2, etiqueta: 'La grieta', mensaje: 'La cáscara se ha agrietado. Algo empuja.' },
  { dia: 4, etiqueta: 'La primera raíz', mensaje: 'Una raíz nueva se agarra a la tierra.' },
  { dia: 6, etiqueta: 'La segunda raíz', mensaje: 'Otra raíz más. Bajo tierra ya hay trabajo hecho.' },
  { dia: 8, etiqueta: 'El germen', mensaje: 'El germen empuja hacia arriba, aunque no se vea.' },
  { dia: 11, etiqueta: 'A un dedo de la luz', mensaje: 'Está a un dedo de la luz.' },
  { dia: 14, etiqueta: 'El brote', mensaje: 'Tu brote ha cruzado la superficie.' },
  { dia: 17, etiqueta: 'La tercera hoja', mensaje: 'Ha brotado una hoja nueva.' },
  { dia: 20, etiqueta: 'La cuarta hoja', mensaje: 'Ha brotado una hoja nueva.' },
  { dia: 24, etiqueta: 'La quinta hoja', mensaje: 'Ha brotado una hoja nueva.' },
  { dia: 28, etiqueta: 'El penacho', mensaje: 'El penacho verdea.' },
  { dia: 33, etiqueta: 'La base se endurece', mensaje: 'Lo tierno se está volviendo madera.' },
  { dia: 38, etiqueta: 'La primera rama', mensaje: 'Tu constancia ha echado su primera rama.' },
  { dia: 44, etiqueta: 'Hojas en la rama', mensaje: 'La rama nueva ya tiene hojas.' },
  { dia: 50, etiqueta: 'La segunda rama', mensaje: 'Tu constancia ha echado una rama nueva.' },
  { dia: 57, etiqueta: 'Más follaje', mensaje: 'Más follaje en tu copa.' },
  { dia: 64, etiqueta: 'Ya es tronco', mensaje: 'Ya no es un tallo. Es un tronco.' },
  { dia: 72, etiqueta: 'La tercera rama', mensaje: 'Tu constancia ha echado una rama nueva.' },
  { dia: 80, etiqueta: 'La copa se une', mensaje: 'Las ramas se han encontrado: ya hay copa.' },
  { dia: 85, etiqueta: 'El primer lucero', mensaje: 'Un lucero nuevo vela tu camino.' },
  { dia: 92, etiqueta: 'Una seta al pie', mensaje: 'Ha brotado una seta al pie del árbol.' },
  { dia: 100, etiqueta: 'Musgo en el tronco', mensaje: 'Cien días. El musgo ya abraza el tronco.' },
  { dia: 115, etiqueta: 'Raíces a la vista', mensaje: 'Tus raíces ya se ven. Lo importante pasaba donde no se veía.' },
  { dia: 125, etiqueta: 'La cuarta rama', mensaje: 'Tu constancia ha echado una rama nueva.' },
  { dia: 135, etiqueta: 'Un nido', mensaje: 'Alguien ha hecho nido en tu árbol.' },
  { dia: 150, etiqueta: 'El segundo lucero', mensaje: 'Otro lucero se suma a tu camino.' },
  { dia: 160, etiqueta: 'La copa se abre', mensaje: 'La copa se está abriendo camino.' },
  { dia: 165, etiqueta: 'Llega un pájaro', mensaje: 'Un pájaro ha elegido tu árbol.' },
  { dia: 180, etiqueta: 'Hierba alta', mensaje: 'La hierba crece a su sombra.' },
  { dia: 190, etiqueta: 'El primer capullo', mensaje: 'Un capullo asoma en la copa.' },
  { dia: 198, etiqueta: 'La flor se abre', mensaje: 'Florece lo que sembraste.' },
  { dia: 200, etiqueta: 'La quinta rama', mensaje: 'Tu constancia ha echado una rama nueva.' },
  { dia: 210, etiqueta: 'Tres flores', mensaje: 'Florece lo que sembraste.' },
  { dia: 220, etiqueta: 'La copa gana altura', mensaje: 'La copa gana altura.' },
  { dia: 225, etiqueta: 'Floración', mensaje: 'Tu árbol está en plena floración.' },
  { dia: 240, etiqueta: 'El primer fruto', mensaje: 'Los esfuerzos están dando frutos.' },
  { dia: 255, etiqueta: 'Más frutos', mensaje: 'Los esfuerzos están dando frutos.' },
  { dia: 270, etiqueta: 'La cosecha', mensaje: 'La copa está cargada: es la cosecha.' },
  { dia: 280, etiqueta: 'La copa se extiende', mensaje: 'La copa se extiende un poco más.' },
  { dia: 285, etiqueta: 'Una luciérnaga', mensaje: 'Una luciérnaga ronda tu copa.' },
  { dia: 300, etiqueta: 'El tercer lucero', mensaje: 'Trescientos días. Otro lucero en tu cielo.' },
  { dia: 310, etiqueta: 'La segunda seta', mensaje: 'Otra seta al pie del árbol.' },
  { dia: 320, etiqueta: 'La rama colgante', mensaje: 'Una rama se inclina, madura.' },
  { dia: 340, etiqueta: 'El primer oro', mensaje: 'Hay oro en las ramas.' },
  { dia: 365, etiqueta: 'Árbol del Héroe', mensaje: 'Un año de camino. El árbol es dorado.' },
  { dia: 385, etiqueta: 'El cuarto lucero', mensaje: 'Otro lucero vela tu camino.' },
  { dia: 410, etiqueta: 'Otra luciérnaga', mensaje: 'Otra luciérnaga ronda tu copa.' },
  { dia: 425, etiqueta: 'Noche de luciérnagas', mensaje: 'Esta noche tu copa está llena de luciérnagas.' },
  { dia: 450, etiqueta: 'Leyenda', mensaje: 'Las estrellas anidan en tu copa.' },
]

export function proximoMomento(dias) {
  return MOMENTOS_ARBOL.find((m) => m.dia > dias) || null
}

// Momentos cruzados entre dos recuentos de días de acción (para el susurro).
export function momentosEntre(desde, hasta) {
  return MOMENTOS_ARBOL.filter((m) => m.dia > desde && m.dia <= hasta)
}

export const MENSAJES_ESTACION = {
  primavera: 'La primavera ha florecido en tu árbol.',
  verano: 'El verano llena tu copa de verde.',
  otono: 'El otoño ha vestido tu árbol de ámbar.',
  invierno: 'Primera nieve sobre tu copa.',
}

const RAMAS = [
  { dia: 38, lado: -1, frac: 0.86, maxLen: 13 },
  { dia: 50, lado: 1, frac: 0.74, maxLen: 14 },
  { dia: 72, lado: -1, frac: 0.58, maxLen: 15 },
  { dia: 125, lado: 1, frac: 0.44, maxLen: 16 },
  { dia: 200, lado: -1, frac: 0.32, maxLen: 14 },
]

const HOJAS_TALLO = [
  { dia: 14, frac: 0.66, lado: -1, rot: -32 },
  { dia: 14, frac: 0.78, lado: 1, rot: 30 },
  { dia: 17, frac: 0.52, lado: 1, rot: 26 },
  { dia: 20, frac: 0.88, lado: -1, rot: -26 },
  { dia: 24, frac: 0.42, lado: -1, rot: -22 },
]

const FLORES = [
  { dia: 198, p: [0.1, -0.75] },
  { dia: 210, p: [-0.7, -0.25] },
  { dia: 210, p: [0.66, -0.2] },
  { dia: 225, p: [-0.4, 0.35] },
  { dia: 225, p: [0.42, 0.42] },
  { dia: 225, p: [-0.92, 0.2] },
  { dia: 225, p: [0.9, 0.22] },
]
const FRUTOS = [
  { dia: 240, p: [-0.5, 0.5] },
  { dia: 255, p: [0.32, 0.62] },
  { dia: 255, p: [0.8, 0.18] },
  { dia: 270, p: [-0.85, 0.14] },
  { dia: 270, p: [0.05, 0.28] },
]
const LUCEROS = [
  { dia: 85, x: 38, y: 26 },
  { dia: 150, x: 82, y: 21 },
  { dia: 300, x: 25, y: 42 },
  { dia: 385, x: 95, y: 36 },
]
const LUCIERNAGAS = [
  { dia: 285, x: 38, y: 56, o: 0.9 },
  { dia: 410, x: 86, y: 48, o: 0.7 },
  { dia: 425, x: 44, y: 40, o: 0.75 },
  { dia: 425, x: 80, y: 66, o: 0.6 },
]

// Adornos de estación (posiciones fijas; se escalan/muestran si hay copa).
const FLORES_PRIMAVERA = [
  [-0.55, -0.5], [0.3, -0.7], [0.85, -0.1], [-0.9, 0.05], [0.05, -0.2],
  [-0.25, 0.5], [0.6, 0.45], [-0.05, 0.05],
]
const PETALOS_AIRE = [[33, 48], [86, 38], [50, 28]]
const HOJAS_CAYENDO = [[31, 50, 35], [85, 40, -25], [49, 29, 60]]
const HOJARASCA = [[38, 84.5], [52, 86], [68, 85.5], [80, 84], [60, 87.5]]
const COPOS = [[28, 32], [88, 26], [40, 18], [72, 44], [22, 56], [94, 60]]

function Estrella({ x, y, r, opacidad = 1 }) {
  const p = `M ${x} ${y - r} L ${x + r * 0.3} ${y - r * 0.3} L ${x + r} ${y} L ${x + r * 0.3} ${y + r * 0.3} L ${x} ${y + r} L ${x - r * 0.3} ${y + r * 0.3} L ${x - r} ${y} L ${x - r * 0.3} ${y - r * 0.3} Z`
  return <path d={p} fill={ORO_CLARO} opacity={opacidad} />
}

function Subsuelo({ d, estacion }) {
  const raiz1 = madura(d, 4, 4)
  const raiz2 = madura(d, 6, 4)
  const germen = d >= 8
  const tipY = lerp(78, 70.5, madura(d, 8, 6))
  return (
    <g>
      {estacion === 'invierno' && (
        <g>
          <ellipse cx="60" cy="86" rx="40" ry="7" fill={NIEVE} opacity="0.16" />
          <path d="M 20 84 Q 60 76.5 100 84" fill="none" stroke={NIEVE} strokeWidth="1.2" opacity="0.35" />
          {COPOS.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="0.8" fill={NIEVE} opacity="0.7" />
          ))}
        </g>
      )}
      {estacion === 'primavera' && PETALOS_AIRE.slice(0, 2).map(([x, y], i) => (
        <ellipse key={`p${i}`} cx={x} cy={y} rx="1.1" ry="0.6" fill="#e8a7b8" opacity="0.8"
          transform={`rotate(${25 + i * 40} ${x} ${y})`} />
      ))}
      <path d="M 50 81.5 Q 60 76.5 70 81.5 Q 60 84.5 50 81.5 Z" fill="#242015" />
      <path d="M 56.5 80 C 56 74.5 58.5 71 60 71 C 61.5 71 64 74.5 63.5 80 C 63 82.5 57 82.5 56.5 80 Z"
        fill={SEMILLA} />
      <path d="M 58.2 73.5 Q 60 75.5 60.3 78.5" fill="none" stroke={ORO_CLARO} strokeWidth="1.1" opacity="0.9" />
      {d >= 2 && (
        <path d="M 59.7 72.3 L 60.5 74.8 L 59.9 77.4" fill="none" stroke="#4a3823" strokeWidth="0.9" />
      )}
      {raiz1 > 0 && (
        <path d={`M 60 82 q -1 ${raiz1 * 4} 0.6 ${raiz1 * 8}`} fill="none"
          stroke={RAIZ} strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
      )}
      {raiz2 > 0 && (
        <path d={`M 58.6 81.5 q -3 ${raiz2 * 3} -4.4 ${raiz2 * 5.5}`} fill="none"
          stroke={RAIZ} strokeWidth="1" strokeLinecap="round" opacity="0.7" />
      )}
      {germen && (
        <g>
          <path d={`M 63 79.5 C 65.5 ${tipY + 5} 64.5 ${tipY + 2} 63.2 ${tipY + 0.5}`}
            fill="none" stroke="#8fd276" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="63" cy={tipY} rx="1.9" ry="1.1" fill="#8fd276"
            transform={`rotate(-30 63 ${tipY})`} />
        </g>
      )}
      <circle cx="60" cy="58" r="13" fill={ORO} opacity="0.08" />
      <path d="M 60 53 l 1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1 Z" fill={ORO_CLARO} />
    </g>
  )
}

function Arbol({ d, pal, estacion }) {
  const g = clamp(Math.pow((d - 14) / 350, 0.6), 0, 1)
  const altura = lerp(9, 44, g)
  const topeY = SUELO_Y - altura
  const w = lerp(1.1, 3.4, Math.pow(g, 0.95))
  const lign = madura(d, 33, 30)
  const colorTronco = mezcla(pal.cla, TRONCO, lign)
  const oroT = madura(d, 340, 50)
  const auraT = madura(d, 365, 35)
  const raicesT = madura(d, 115, 30)
  const invierno = estacion === 'invierno'
  const otono = estacion === 'otono'
  const primavera = estacion === 'primavera'

  // --- lóbulos de la copa (la silueta cambia de forma con los días) ---
  const lobulos = []
  if (d >= 28) lobulos.push([60, topeY + 2, lerp(2.5, 12.5, madura(d, 28, 240))])
  const ramas = []
  RAMAS.forEach((r) => {
    if (d < r.dia) return
    const len = lerp(2.5, r.maxLen, madura(d, r.dia, 60))
    const ancY = SUELO_Y - altura * r.frac
    const ancX = 60 + r.lado * w * 0.5
    const tipX = ancX + r.lado * len * 0.8
    const tipY = ancY - len * 0.6
    ramas.push({ ancX, ancY, tipX, tipY, len })
    if (d >= r.dia + 6) {
      lobulos.push([tipX, tipY - 1, lerp(1.8, 8 + 4.5 * (1 - r.frac), madura(d, r.dia + 6, 70))])
    }
  })
  if (d >= 80) {
    const rl = lerp(2, 9.5, madura(d, 80, 120))
    lobulos.push([60 - (7 + 8 * g), topeY + 6, rl])
    lobulos.push([60 + (7 + 8 * g), topeY + 5, rl * 0.94])
  }
  if (d >= 160) lobulos.push([60 - (13 + 7 * g), topeY + 9, lerp(2, 8, madura(d, 160, 90))])
  if (d >= 220) lobulos.push([62, topeY - 4, lerp(2, 9, madura(d, 220, 90))])
  if (d >= 280) lobulos.push([60 + (14 + 7 * g), topeY + 8, lerp(2, 8.5, madura(d, 280, 90))])

  const copaX = 60
  const copaY = topeY + 4
  const copaR = lerp(5, 26, g)
  const hayCopa = lobulos.length > 0

  const capa = (color, dx, dy, esc, opacidad = 1, minR = 0) =>
    lobulos
      .filter(([, , r]) => r > minR)
      .map(([x, y, r], i) => (
        <circle key={i} cx={x + dx * r} cy={y + dy * r} r={r * esc} fill={color} opacity={opacidad} />
      ))

  return (
    <g>
      {LUCEROS.map((l, i) => {
        if (d < l.dia) return null
        const op = madura(d, l.dia, 12)
        return (
          <g key={`lc${i}`}>
            <circle cx={l.x} cy={l.y} r="0.9" fill={LUCERO} opacity={op * 0.9} />
            <circle cx={l.x} cy={l.y} r="2.6" fill={LUCERO} opacity={op * 0.12} />
          </g>
        )
      })}

      {/* nieve en el suelo (invierno) */}
      {invierno && (
        <g>
          <ellipse cx="60" cy="86" rx="40" ry="7" fill={NIEVE} opacity="0.16" />
          <path d="M 20 84 Q 60 76.5 100 84" fill="none" stroke={NIEVE} strokeWidth="1.2" opacity="0.35" />
        </g>
      )}

      {raicesT > 0 && (
        <g opacity={raicesT}>
          <path d={`M ${60 - w} ${SUELO_Y - 1} Q ${54 - w} 84 ${50 - w} 88`} fill="none"
            stroke={mezcla('#5a452c', ORO, oroT * 0.6)} strokeWidth="2" strokeLinecap="round" />
          <path d={`M ${60 + w} ${SUELO_Y - 1} Q ${66 + w} 84 ${70 + w} 88`} fill="none"
            stroke={mezcla('#5a452c', ORO, oroT * 0.6)} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {d >= 180 && [[34, 0], [87, 1], [46, 2], [76, 3]].map(([x, i]) => (
        <g key={`hi${i}`} opacity={madura(d, 180, 20) * (invierno ? 0.5 : 0.9)}>
          <path d={`M ${x} ${SUELO_Y + 2} q -1.4 -3.6 -2.6 -4.8`} fill="none" stroke={pal.osc} strokeWidth="1" strokeLinecap="round" />
          <path d={`M ${x} ${SUELO_Y + 2} q 0.2 -4.4 -0.2 -5.8`} fill="none" stroke={pal.med} strokeWidth="1" strokeLinecap="round" />
          <path d={`M ${x} ${SUELO_Y + 2} q 1.6 -3.4 2.8 -4.4`} fill="none" stroke={pal.osc} strokeWidth="1" strokeLinecap="round" />
        </g>
      ))}

      {/* hojarasca de otoño en el suelo */}
      {otono && hayCopa && HOJARASCA.map(([x, y], i) => (
        <ellipse key={`ho${i}`} cx={x} cy={y} rx="1.6" ry="0.8" fill={pal.cla}
          opacity="0.75" transform={`rotate(${i * 37 % 70 - 35} ${x} ${y})`} />
      ))}

      <path
        d={`M ${60 - w} ${SUELO_Y}
            C ${60 - w * 0.9} ${SUELO_Y - altura * 0.4} ${60 - w * 0.55} ${SUELO_Y - altura * 0.7} ${60 - w * 0.4} ${topeY + (hayCopa ? 6 : 0)}
            L ${60 + w * 0.4} ${topeY + (hayCopa ? 6 : 0)}
            C ${60 + w * 0.55} ${SUELO_Y - altura * 0.66} ${60 + w * 0.9} ${SUELO_Y - altura * 0.36} ${60 + w} ${SUELO_Y}
            C ${60 + w + 1.6} ${SUELO_Y + 1.2} ${60 + w + 2.6} ${SUELO_Y + 2} ${60 + w + 3.2} ${SUELO_Y + 3}
            L ${60 - w - 3.2} ${SUELO_Y + 3}
            C ${60 - w - 2.6} ${SUELO_Y + 2} ${60 - w - 1.6} ${SUELO_Y + 1.2} ${60 - w} ${SUELO_Y} Z`}
        fill={colorTronco}
      />

      {d >= 100 && (
        <g opacity={madura(d, 100, 20)}>
          <circle cx={60 - w * 0.9} cy={SUELO_Y - 1.5} r="1.4" fill={pal.osc} />
          <circle cx={60 - w * 0.2} cy={SUELO_Y + 0.2} r="1" fill={pal.med} />
          <circle cx={60 + w * 0.75} cy={SUELO_Y - 0.6} r="1.1" fill={pal.osc} />
        </g>
      )}

      {ramas.map((r, i) => (
        <path key={`r${i}`}
          d={`M ${r.ancX} ${r.ancY} Q ${(r.ancX + r.tipX) / 2} ${r.ancY - r.len * 0.4} ${r.tipX} ${r.tipY}`}
          fill="none" stroke={colorTronco} strokeWidth={clamp(w * 0.8, 1, 2.6)} strokeLinecap="round" />
      ))}

      {d >= 320 && (
        <g opacity={madura(d, 320, 25)}>
          <path d={`M ${60 + w * 0.3} ${topeY + 5} Q 75 ${topeY + 3} 81 ${topeY + 12}`}
            fill="none" stroke={colorTronco} strokeWidth="2" strokeLinecap="round" />
          <circle cx="82" cy={topeY + 14} r="4.4" fill={pal.med} />
          <circle cx="80.8" cy={topeY + 12.6} r="2.6" fill={pal.cla} />
        </g>
      )}

      {HOJAS_TALLO.map((h, i) => {
        if (d < h.dia) return null
        const op = clamp((70 - d) / 18, 0, 1)
        if (op <= 0) return null
        const y = SUELO_Y - altura * h.frac
        const x = 60 + h.lado * (w * 0.6 + 2.8)
        return (
          <ellipse key={`h${i}`} cx={x} cy={y} rx="4.2" ry="1.9" opacity={op}
            fill={i % 2 ? pal.bri : pal.cla} transform={`rotate(${h.rot} ${x} ${y})`} />
        )
      })}

      {hayCopa && (
        <g>
          {capa(pal.med, 0, 0, 1)}
          {capa(pal.osc, 0.16, 0.24, 0.82, 0.9, 2.5)}
          {capa(pal.med, -0.06, -0.1, 0.9)}
          {capa(pal.cla, -0.2, -0.28, 0.68, 1, 2.5)}
          {capa(pal.bri, -0.3, -0.4, 0.34, 1, 4)}
          {oroT > 0 && capa(ORO, 0, -0.06, 0.95, oroT * 0.55)}
          {oroT > 0 && capa(ORO_CLARO, -0.22, -0.3, 0.6, oroT * 0.5, 3)}
          {/* nieve posada sobre los lóbulos (invierno) */}
          {invierno && lobulos.filter(([, , r]) => r > 3).map(([x, y, r], i) => (
            <ellipse key={`nv${i}`} cx={x - r * 0.05} cy={y - r * 0.6} rx={r * 0.72} ry={r * 0.34}
              fill={NIEVE} opacity="0.85" />
          ))}
          {/* flores de primavera repartidas por la copa */}
          {primavera && copaR > 8 && FLORES_PRIMAVERA.map(([fx, fy], i) => (
            <g key={`fp${i}`}>
              <circle cx={copaX + fx * copaR} cy={copaY + fy * copaR * 0.8} r="1.2" fill="#e8a7b8" />
              <circle cx={copaX + fx * copaR} cy={copaY + fy * copaR * 0.8} r="0.45" fill="#f7e6ea" />
            </g>
          ))}
        </g>
      )}
      {!hayCopa && <ellipse cx="60" cy={topeY - 1} rx="2" ry="1.2" fill={pal.bri} />}

      {/* pétalos (primavera) y hojas cayendo (otoño) */}
      {primavera && hayCopa && PETALOS_AIRE.map(([x, y], i) => (
        <ellipse key={`pa${i}`} cx={x} cy={y} rx="1.1" ry="0.6" fill="#e8a7b8" opacity="0.8"
          transform={`rotate(${20 + i * 30} ${x} ${y})`} />
      ))}
      {otono && hayCopa && HOJAS_CAYENDO.map(([x, y, rot], i) => (
        <ellipse key={`hc${i}`} cx={x} cy={y} rx="1.7" ry="0.85" fill={pal.bri} opacity="0.9"
          transform={`rotate(${rot} ${x} ${y})`} />
      ))}
      {/* copos de nieve en el aire (invierno) */}
      {invierno && COPOS.map(([x, y], i) => (
        <circle key={`cp${i}`} cx={x} cy={y} r="0.8" fill={NIEVE} opacity="0.7" />
      ))}

      {d >= 92 && (
        <g opacity={madura(d, 92, 15)}>
          <path d="M 43.8 81.8 C 43.6 79.4 44 78.1 44.9 78.1 C 45.8 78.1 46.2 79.4 46 81.8 Z" fill="#e8dcc0" />
          <path d="M 41 78.4 Q 44.9 72.8 48.8 78.4 Q 44.9 80.1 41 78.4 Z" fill="#a35a3f" />
          <circle cx="43.9" cy="76.3" r="0.55" fill="#e8dcc0" />
          <circle cx="46.4" cy="76.8" r="0.45" fill="#e8dcc0" />
        </g>
      )}
      {d >= 310 && (
        <g opacity={madura(d, 310, 15)}>
          <path d="M 74.6 81.4 C 74.5 79.6 74.8 78.6 75.4 78.6 C 76 78.6 76.3 79.6 76.2 81.4 Z" fill="#e8dcc0" />
          <path d="M 72.6 78.8 Q 75.4 74.6 78.2 78.8 Q 75.4 80.2 72.6 78.8 Z" fill="#8f4f38" />
          <circle cx="75" cy="77.2" r="0.4" fill="#e8dcc0" />
        </g>
      )}

      {d >= 135 && ramas[0] && (
        <g opacity={madura(d, 135, 15)}>
          <ellipse cx={ramas[0].tipX + 2.4} cy={ramas[0].tipY + 2} rx="3.2" ry="1.7" fill="#6b4f2e" />
          <ellipse cx={ramas[0].tipX + 2.4} cy={ramas[0].tipY + 1.3} rx="2.2" ry="0.95" fill="#4a3823" />
          {d >= 165 && (
            <g opacity={madura(d, 165, 12)}>
              <circle cx={ramas[0].tipX + 2.2} cy={ramas[0].tipY - 0.7} r="1.7" fill="#7a8aa8" />
              <circle cx={ramas[0].tipX + 3.7} cy={ramas[0].tipY - 1.6} r="1.1" fill="#8e9cb8" />
              <path d={`M ${ramas[0].tipX + 4.7} ${ramas[0].tipY - 1.7} l 1.6 0.55 l -1.6 0.55 Z`} fill={ORO} />
            </g>
          )}
        </g>
      )}

      {d >= 190 && d < 198 && (
        <ellipse cx={copaX + 0.1 * copaR} cy={copaY - 0.75 * copaR * 0.8} rx="1.2" ry="1.7"
          fill={mezcla(pal.bri, ORO_CLARO, madura(d, 190, 8))} />
      )}
      {FLORES.map((f, i) => {
        if (d < f.dia) return null
        const x = copaX + f.p[0] * copaR
        const y = copaY + f.p[1] * copaR * 0.8
        return (
          <g key={`fl${i}`} opacity={madura(d, f.dia, 6)}>
            <circle cx={x} cy={y} r="1.7" fill={ORO_CLARO} />
            <circle cx={x} cy={y} r="0.6" fill="#fff4d6" />
          </g>
        )
      })}
      {FRUTOS.map((f, i) => {
        if (d < f.dia) return null
        const x = copaX + f.p[0] * copaR
        const y = copaY + f.p[1] * copaR * 0.85
        return (
          <g key={`fr${i}`} opacity={madura(d, f.dia, 8)}>
            <circle cx={x} cy={y} r="2.6" fill={ORO} />
            <circle cx={x - 0.8} cy={y - 0.8} r="0.85" fill={ORO_CLARO} />
          </g>
        )
      })}

      {LUCIERNAGAS.map((l, i) => {
        if (d < l.dia) return null
        return <circle key={`lu${i}`} cx={l.x} cy={l.y} r="1.1" fill={ORO_CLARO}
          opacity={l.o * madura(d, l.dia, 15)} />
      })}

      {auraT > 0 && (
        <circle cx="60" cy="56" r="49" fill="none" stroke={ORO} strokeWidth="1" opacity={auraT * 0.4} />
      )}
      {d >= 450 && (
        <g>
          <circle cx="60" cy="56" r="44" fill="none" stroke={ORO_CLARO} strokeWidth="0.6" opacity="0.3" />
          <Estrella x={44} y={24} r={2.4} opacidad={0.95} />
          <Estrella x={76} y={18} r={2.9} opacidad={0.95} />
          <Estrella x={59} y={14} r={2} opacidad={0.8} />
        </g>
      )}
    </g>
  )
}

export default function Avatar({ dias = 0, tam = 120, mes }) {
  const d = Math.max(0, dias)
  const etapa = etapaArbol(d)
  const mesReal = mes || new Date().getMonth() + 1
  const estacion = estacionDeMes(mesReal)
  const pal = PALETAS[estacion]
  const idBase = `av-${d}-${mesReal}`
  return (
    <svg viewBox="0 0 120 120" width={tam} height={tam} role="img"
      aria-label={`${t('Tu árbol', 'Your tree')}: ${nombreEtapaArbol(etapa)}`}>
      <defs>
        <radialGradient id={`${idBase}-cielo`} cx="50%" cy="30%" r="80%">
          <stop offset="0%" stopColor={pal.cielo} />
          <stop offset="100%" stopColor="#10141f" />
        </radialGradient>
        <clipPath id={`${idBase}-rec`}>
          <circle cx="60" cy="60" r="56" />
        </clipPath>
      </defs>
      <circle cx="60" cy="60" r="56" fill="#141826" stroke="#2a3045" strokeWidth="2" />
      <g clipPath={`url(#${idBase}-rec)`}>
        <circle cx="60" cy="60" r="56" fill={`url(#${idBase}-cielo)`} />
        <ellipse cx="60" cy="86" rx="42" ry="9" fill="#1c1712" />
        <path d="M 18 84 Q 60 76 102 84" fill="none" stroke="#39301f" strokeWidth="1.6" />
        {d < 14 ? <Subsuelo d={d} estacion={estacion} /> : <Arbol d={d} pal={pal} estacion={estacion} />}
      </g>
    </svg>
  )
}
