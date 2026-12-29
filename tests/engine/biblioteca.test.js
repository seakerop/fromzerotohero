import { describe, expect, it } from 'vitest'
import { crearEjercicio, ejercicioLlamado, ejerciciosRecientes, sinAcentos, usoDeEjercicio } from '../../src/engine/biblioteca.js'
import { simularVida } from '../simulacion.js'

const vida = simularVida({ hasta: '2026-12-29', dias: 40 })
const datos = { nombre: '  Sentadilla búlgara lenta ', grupo: 'pierna', medida: 'peso_reps', equipo: 'mancuerna' }

describe('biblioteca', () => {
  it('crea con id legible y sin repetirlo', () => {
    const uno = crearEjercicio(vida, datos)
    expect(uno.ejercicio).toMatchObject({ id: 'sentadilla-bulgara-lenta', nombre: 'Sentadilla búlgara lenta', personalizado: true })
    const dos = crearEjercicio(uno.estado, datos)
    expect(dos.ejercicio.id).toBe('sentadilla-bulgara-lenta-2')
    expect(crearEjercicio(vida, { ...datos, nombre: '★★' }).ejercicio.id).toBe('ejercicio')
    expect(vida.ejercicios.some((x) => x.personalizado)).toBe(false)
  })

  it('sabe si se está usando y dónde', () => {
    const { estado, ejercicio } = crearEjercicio(vida, datos)
    expect(usoDeEjercicio(estado, ejercicio.id)).toBeNull()
    expect(usoDeEjercicio(estado, vida.rutinas[0].dias[0].ejercicios[0].ejercicioId)).toBe('rutina')
    const sinRutinas = { ...estado, rutinas: [] }
    expect(usoDeEjercicio(sinRutinas, vida.sesiones[0].ejercicios[0].ejercicioId)).toBe('historial')
    const enSesion = { ...estado, sesionActiva: { ejercicios: [{ ejercicioId: ejercicio.id, series: [] }] } }
    expect(usoDeEjercicio(enSesion, ejercicio.id)).toBe('sesion')
    const conMeta = { ...estado, metas: [{ id: 'm1', tipo: 'marca', ejercicioId: ejercicio.id }] }
    expect(usoDeEjercicio(conMeta, ejercicio.id)).toBe('meta')
  })

  it('los recientes salen de lo último entrenado, sin repetir', () => {
    const recientes = ejerciciosRecientes(vida)
    expect(recientes).toHaveLength(5)
    expect(recientes[0].id).toBe(vida.sesiones.at(-1).ejercicios[0].ejercicioId)
    expect(new Set(recientes.map((x) => x.id)).size).toBe(5)
    expect(ejerciciosRecientes({ ...vida, sesiones: [] })).toEqual([])
  })

  it('reconoce uno que ya existe aunque se escriba de otra forma', () => {
    expect(ejercicioLlamado(vida.ejercicios, ' PRESS BÁNCA ').id).toBe('press-banca')
    expect(ejercicioLlamado(vida.ejercicios, 'Press banca con pausa')).toBeNull()
  })

  it('busca sin acentos', () => {
    expect(sinAcentos('Búlgara Ñu')).toBe('bulgara nu')
  })
})
