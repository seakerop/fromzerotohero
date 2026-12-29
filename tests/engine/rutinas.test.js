import { afterEach, describe, expect, it } from 'vitest'
import { PLANTILLAS } from '../../src/data/plantillas-rutinas.js'
import { diaVacio, editarDia, editarRutina, mover, reponer, rutinaDePlantilla, rutinaVacia } from '../../src/engine/rutinas.js'
import { establecerIdioma } from '../../src/i18n/idioma.js'

afterEach(() => establecerIdioma('es'))

describe('copiar una recomendada', () => {
  it('sale con todos sus días y ejercicios, cada uno con su id', () => {
    for (const plantilla of PLANTILLAS) {
      const rutina = rutinaDePlantilla(plantilla)
      expect(rutina.dias).toHaveLength(plantilla.dias.length)
      expect(new Set([rutina.id, ...rutina.dias.map((d) => d.id)]).size).toBe(plantilla.dias.length + 1)
      expect(rutina.dias.map((d) => d.ejercicios.length)).toEqual(plantilla.dias.map((d) => d.ejercicios.length))
      expect(rutina.dias.every((d) => d.nombre)).toBe(true)
    }
  })

  it('es una copia: tocarla no cambia la recomendada', () => {
    const rutina = rutinaDePlantilla(PLANTILLAS[0])
    rutina.dias[0].ejercicios[0].seriesObjetivo = 99
    expect(PLANTILLAS[0].dias[0].ejercicios[0].seriesObjetivo).not.toBe(99)
  })

  it('nace en el idioma del momento', () => {
    const enEspanol = rutinaDePlantilla(PLANTILLAS.find((p) => p.id === 'fb-abc'))
    establecerIdioma('en')
    const enIngles = rutinaDePlantilla(PLANTILLAS.find((p) => p.id === 'casa-abc'))
    expect(enEspanol.nombre).toBe('Full body A/B/C')
    expect(enIngles.nombre).not.toMatch(/casa/i)
  })
})

describe('editar', () => {
  const rutina = { ...rutinaVacia('Mía'), dias: [diaVacio('A'), diaVacio('B')] }
  const estado = { otra: 'cosa', rutinas: [rutina, rutinaVacia('Otra')] }

  it('cambia solo esa rutina y no toca el estado de antes', () => {
    const despues = editarRutina(estado, rutina.id, (r) => ({ ...r, nombre: 'Nueva' }))
    expect(despues.rutinas.map((r) => r.nombre)).toEqual(['Nueva', 'Otra'])
    expect(despues.otra).toBe('cosa')
    expect(estado.rutinas[0].nombre).toBe('Mía')
  })

  it('cambia solo ese día', () => {
    const despues = editarDia(estado, rutina.id, rutina.dias[1].id, (d) => ({ ...d, nombre: 'Pierna' }))
    expect(despues.rutinas[0].dias.map((d) => d.nombre)).toEqual(['A', 'Pierna'])
  })
})

describe('ordenar', () => {
  it('mueve un sitio y en los bordes no hace nada', () => {
    expect(mover(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
    expect(mover(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c'])
    expect(mover(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c'])
  })

  it('deshacer un borrado lo devuelve a su sitio', () => {
    const [a, b, c] = ['a', 'b', 'c'].map((id) => ({ id }))
    expect(reponer([a, c], 1, b)).toEqual([a, b, c])
    expect(reponer([], 0, a)).toEqual([a])
    // Lo habías vuelto a añadir: ni repetido ni en otro sitio.
    expect(reponer([a, c, { id: 'b', otra: true }], 1, b)).toEqual([a, b, c])
  })
})
