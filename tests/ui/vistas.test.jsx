import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { migrar } from '../../src/db/db.js'
import { aplicar } from '../../src/engine/motor.js'
import { ponerAlDia } from '../../src/engine/puestaAlDia.js'
import { establecerIdioma } from '../../src/i18n/idioma.js'
import Ajustes from '../../src/vistas/Ajustes.jsx'
import Entreno from '../../src/vistas/Entreno.jsx'
import Home from '../../src/vistas/Home.jsx'
import Progreso from '../../src/vistas/Progreso.jsx'
import Rutinas from '../../src/vistas/Rutinas.jsx'
import { roturas } from '../danos.js'
import { simularVida, vidaCompleta } from '../simulacion.js'

const HOY = '2026-12-29'
const nada = () => {}
const PANTALLAS = [
  [Home], [Entreno], [Ajustes], [Rutinas], [Rutinas, 'plantillas'], [Rutinas, 'biblioteca'],
  [Progreso, 'fuerza'], [Progreso, 'diario'], [Progreso, 'cuerpo'], [Progreso, 'metas'], [Progreso, 'logros'],
]

const pintar = (estado, pantallas = PANTALLAS) => pantallas.map(([Vista, ver]) => renderToString(
  <Vista estado={estado} extra={ver ? { ver } : null} actualizarEstado={nada} aplicarEvento={nada} irA={nada} avisar={nada} cerrarSusurro={nada} />
))

function abrir(guardado) {
  const e = ponerAlDia(migrar(guardado))
  return e.perfil ? aplicar(e, { tipo: 'tick_diario', hoy: HOY }).estado : e
}

afterEach(() => {
  establecerIdioma('es')
  vi.useRealTimers()
})

describe('todas las pantallas se pintan', () => {
  const VIDAS = {
    'recién llegado': simularVida({ hasta: HOY, dias: 0 }),
    'tres meses': simularVida({ hasta: HOY, dias: 90 }),
    'con de todo': vidaCompleta({ hasta: HOY, dias: 40 }),
  }
  for (const [quien, vida] of Object.entries(VIDAS)) {
    it.each(['es', 'en'])(`${quien}, en %s y sin datos raros a la vista`, (idioma) => {
      establecerIdioma(idioma)
      for (const html of pintar(abrir(vida))) expect(html).not.toMatch(/NaN|undefined|\[object/)
    })
  }

  // El 29-12-2026 es martes y el plan es lunes, miércoles y viernes.
  it('quien no ha entrenado nunca puede empezar aunque hoy toque descansar', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 29, 12) })
    const [nueva] = pintar(abrir(simularVida({ hasta: HOY, dias: 0 })), [[Home]])
    expect(nueva).toContain('Tu primera gesta')
    expect(nueva).not.toContain('Hoy toca descansar')

    const [veterana] = pintar(abrir(simularVida({ hasta: '2026-12-28', dias: 60 })), [[Home]])
    expect(veterana).toContain('Hoy toca descansar')
  })

  it('también si falta un dato cualquiera', () => {
    const vida = ponerAlDia(migrar(vidaCompleta({ hasta: HOY, dias: 12 })))
    vida.ejercicios = vida.ejercicios.slice(0, 30)
    const sinBiblioteca = PANTALLAS.filter(([, ver]) => ver !== 'biblioteca' && ver !== 'plantillas')
    const fallan = []
    for (const [cual, roto] of roturas(vida, [null])) {
      try {
        const e = abrir(roto)
        if (e.perfil) pintar(e, sinBiblioteca)
      } catch (error) {
        fallan.push(`${cual}: ${error.message}`)
      }
    }
    expect(fallan).toEqual([])
  }, 60000)
})
