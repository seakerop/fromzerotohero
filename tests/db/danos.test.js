import { describe, expect, it } from 'vitest'
import { migrar } from '../../src/db/db.js'
import { exportarJSON, importarCopia } from '../../src/db/exportar.js'
import { aplicar, diasCamino } from '../../src/engine/motor.js'
import { metasRecienCumplidas } from '../../src/engine/metas.js'
import { ponerAlDia } from '../../src/engine/puestaAlDia.js'
import { roturas } from '../danos.js'
import { vidaCompleta } from '../simulacion.js'

const HOY = '2026-12-29'
const VIDA = ponerAlDia(migrar(vidaCompleta({ hasta: HOY, dias: 12 })))
VIDA.ejercicios = VIDA.ejercicios.slice(0, 30) // la biblioteca se repone sola

// Lo mismo que hace la app al abrirse.
function abrir(guardado) {
  let e = ponerAlDia(migrar(guardado))
  if (!e.perfil) return e
  e = aplicar(e, { tipo: 'tick_diario', hoy: HOY }).estado
  e = aplicar(e, { tipo: 'revisar', hoy: HOY }).estado
  diasCamino(e)
  metasRecienCumplidas(e)
  return e
}

describe('un dato roto no deja la app sin abrir', () => {
  it('sea el que sea y tenga lo que tenga', () => {
    const fallan = []
    for (const [cual, roto] of roturas(VIDA, [undefined, null, NaN, 7, 'texto', [], {}])) {
      try {
        abrir(roto)
      } catch (error) {
        fallan.push(`${cual}: ${error.message}`)
      }
    }
    expect(fallan).toEqual([])
  }, 60000)

  it('se pierde ese dato y nada más', () => {
    const roto = structuredClone(VIDA)
    roto.sesiones[1] = null
    roto.sesiones[2].ejercicios[0] = 'texto'
    roto.pasos[0] = {}
    const e = migrar(roto)
    expect(e.sesiones).toHaveLength(VIDA.sesiones.length - 1)
    expect(e.sesiones[1].ejercicios).toEqual(VIDA.sesiones[2].ejercicios.slice(1))
    expect(e.pasos).toEqual(VIDA.pasos.slice(1))
    expect(e.cuerpo).toEqual(VIDA.cuerpo)
  })

  it('unos datos sanos pasan sin que les falte nada, también por una copia', () => {
    expect(migrar(structuredClone(VIDA))).toEqual(VIDA)
    const { estado } = importarCopia(exportarJSON(VIDA, HOY))
    expect(estado).toEqual({ ...VIDA, ajustes: { ...VIDA.ajustes, ultimaCopia: HOY }, cuerpo: { ...VIDA.cuerpo, fotos: [] } })
  })
})
