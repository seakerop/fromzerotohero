import { useEffect, useRef, useState } from 'react'
import { NIVEL, useAtras } from '../atras.js'
import { IconoVolver } from '../components/Iconos.jsx'
import { leerKg } from '../engine/medidas.js'
import { rutinaDePlantilla } from '../engine/rutinas.js'
import { t } from '../i18n/idioma.js'
import Bienvenida from './onboarding/Bienvenida.jsx'
import { Nombre, Partida, Plan, plantillaElegida, Rutina } from './onboarding/pasos.jsx'
import Revelacion from './onboarding/Revelacion.jsx'

const PASOS = [Nombre, Partida, Plan, Rutina]

// Cuánto ejercicio haces ahora, según lo que has contado de las pesas: sirve
// para el punto de partida de Constancia.
const DIAS_AHORA = { ninguna: 0, algo: 1, habitual: 3 }

export default function Onboarding({ alTerminar, alUsarCopia, alCambiarIdioma, avisar }) {
  const [i, setI] = useState(-1) // -1 = bienvenida; PASOS.length = revelación
  const [r, setR] = useState({
    apodo: '', experiencia: null, pasosDia: null, peso: '', dondeEntrena: 'gym', dias: [1, 3, 5], plantillaId: null, conRutina: true,
  })
  const tituloRef = useRef(null)
  const terminado = useRef(false)
  const poner = (cambio) => setR((antes) => ({ ...antes, ...cambio }))

  useAtras(i >= 0, () => setI(i - 1), NIVEL.vista)

  useEffect(() => {
    window.scrollTo(0, 0)
    // Que el lector de pantalla lea el paso nuevo; el primero enfoca el campo.
    if (i > 0 && tituloRef.current) tituloRef.current.focus({ preventScroll: true })
  }, [i])

  if (i < 0) {
    return <Bienvenida alEmpezar={() => setI(0)} alUsarCopia={alUsarCopia} alCambiarIdioma={alCambiarIdioma} avisar={avisar} />
  }

  if (i === PASOS.length) {
    const perfil = {
      apodo: r.apodo.trim(),
      experiencia: r.experiencia,
      pasosDia: r.pasosDia,
      diasEjercicioSemana: DIAS_AHORA[r.experiencia],
      pesoKg: leerKg(r.peso),
      diasPlanificados: r.dias,
    }
    const empezar = () => {
      if (terminado.current) return
      terminado.current = true
      alTerminar({
        ...perfil,
        dondeEntrena: r.dondeEntrena,
        rutina: r.conRutina ? rutinaDePlantilla(plantillaElegida(r)) : null,
      })
    }
    return <Revelacion perfil={perfil} alEmpezar={empezar} />
  }

  const { titulo, frase, listo, seguir, Cuerpo } = PASOS[i]
  const avanzar = (cambio) => {
    if (!listo(r)) return
    poner(cambio)
    setI(i + 1)
  }

  return (
    <div className="onb">
      <header className="onb-cab">
        <button type="button" className="rut-info" onClick={() => setI(i - 1)} aria-label={t('Atrás', 'Back')}><IconoVolver tam={22} /></button>
        <div className="onb-puntos-paso" role="img" aria-label={t(`Paso ${i + 1} de ${PASOS.length}`, `Step ${i + 1} of ${PASOS.length}`)}>
          {PASOS.map((_, j) => <span key={j} className={j <= i ? 'onb-hecho' : undefined} />)}
        </div>
      </header>
      <div className="onb-paso" key={i}>
        <h1 ref={tituloRef} tabIndex={-1}>{titulo()}</h1>
        <p className="texto-suave">{frase()}</p>
        <Cuerpo r={r} poner={poner} alSeguir={() => avanzar({})} alSaltar={() => avanzar({ conRutina: false })} />
      </div>
      <div className="onb-pie">
        <button type="button" className="btn btn-primario btn-grande" disabled={!listo(r)} onClick={() => avanzar({ conRutina: true })}>
          {seguir ? seguir() : t('Seguir', 'Continue')}
        </button>
      </div>
    </div>
  )
}
