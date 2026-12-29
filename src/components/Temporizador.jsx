import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n/idioma.js'

// El descanso entre series. Vive en la sesión en curso (hasta cuándo dura), no
// aquí: sigue contando aunque cambies de pestaña o se bloquee el móvil.
//
// iOS solo deja arrancar el audio dentro de un toque: al marcar cada serie se
// llama a desbloquearAudio() y el pitido reutiliza ese contexto después.
let ctxAudio = null

export function desbloquearAudio() {
  try {
    const Contexto = window.AudioContext || window.webkitAudioContext
    if (!Contexto) return
    // Tras un bloqueo o una llamada iOS lo deja «interrupted», y a veces ya no
    // despierta: se empieza otro.
    if (ctxAudio && !['running', 'suspended'].includes(ctxAudio.state)) {
      ctxAudio.close().catch(() => {})
      ctxAudio = null
    }
    if (!ctxAudio) ctxAudio = new Contexto()
    if (ctxAudio.state === 'suspended') ctxAudio.resume().catch(() => {})
  } catch {
    ctxAudio = null
  }
}

function pitar() {
  try {
    if (!ctxAudio) desbloquearAudio()
    const ctx = ctxAudio
    if (!ctx) return
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    const osc = ctx.createOscillator()
    const ganancia = ctx.createGain()
    const t0 = ctx.currentTime
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, t0)
    osc.frequency.setValueAtTime(880, t0 + 0.3)
    osc.frequency.setValueAtTime(1175, t0 + 0.6)
    ganancia.gain.setValueAtTime(0.0001, t0)
    ;[0, 0.3, 0.6].forEach((d) => {
      ganancia.gain.setValueAtTime(0.0001, t0 + d)
      ganancia.gain.exponentialRampToValueAtTime(0.4, t0 + d + 0.03)
      ganancia.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.24)
    })
    osc.connect(ganancia)
    ganancia.connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + 0.95)
    osc.onended = () => {
      osc.disconnect()
      ganancia.disconnect()
    }
  } catch {
    // sin audio no se rompe el descanso
  }
}

export default function Temporizador({ hasta, total, alAlargar, alCerrar }) {
  const [ahora, setAhora] = useState(() => Date.now())
  const cerrarRef = useRef(alCerrar)
  cerrarRef.current = alCerrar

  useEffect(() => {
    setAhora(Date.now())
    const reloj = setInterval(() => setAhora(Date.now()), 250)
    return () => clearInterval(reloj)
  }, [hasta])

  const terminado = ahora >= hasta
  useEffect(() => {
    if (!terminado) return undefined
    // Si acabó con el móvil bloqueado, al volver ya no hay nada que avisar.
    const tarde = Date.now() - hasta > 5000
    if (!tarde) {
      pitar()
      navigator.vibrate?.([220, 110, 220])
    }
    const cierre = setTimeout(() => cerrarRef.current(), tarde ? 0 : 4000)
    return () => clearTimeout(cierre)
  }, [terminado, hasta])

  const restante = Math.max(0, Math.ceil((hasta - ahora) / 1000))
  const parte = Math.min(1, Math.max(0, (hasta - ahora) / (total * 1000)))

  return (
    <div className={terminado ? 'ent-tempo ent-tempo-fin' : 'ent-tempo'} role="timer">
      <div className="ent-tempo-barra">
        <div className="ent-tempo-barra-relleno" style={{ transform: `scaleX(${parte})` }} />
      </div>
      <div className="ent-tempo-fila">
        <div className="ent-tempo-info">
          <span className="ent-tempo-etiqueta" aria-live="polite">
            {terminado ? t('A por la siguiente', 'On to the next') : t('Descanso', 'Rest')}
          </span>
          <span className="ent-tempo-cuenta">
            {Math.floor(restante / 60)}:{String(restante % 60).padStart(2, '0')}
          </span>
        </div>
        <button type="button" className="btn ent-tempo-btn" onClick={() => alAlargar(30)}>+30 s</button>
        <button type="button" className="btn ent-tempo-btn" onClick={alCerrar}>
          {terminado ? t('Cerrar', 'Close') : t('Saltar', 'Skip')}
        </button>
      </div>
    </div>
  )
}
