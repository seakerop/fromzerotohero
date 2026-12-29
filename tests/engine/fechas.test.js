import { afterAll, beforeAll, describe, it, expect } from 'vitest'
import {
  claveDia,
  claveSemana,
  diaISO,
  diasEntre,
  sumarDias,
  formatearFecha,
  formatearFechaConDia,
  formatearMes,
} from '../../src/engine/fechas.js'
import { establecerIdioma } from '../../src/i18n/idioma.js'

describe('claveDia (corte a las 04:00)', () => {
  it('una sesión a la 01:30 del martes cuenta como lunes', () => {
    expect(claveDia(new Date(2026, 6, 21, 1, 30))).toBe('2026-07-20')
  })

  it('a las 03:59 todavía es el día anterior', () => {
    expect(claveDia(new Date(2026, 6, 21, 3, 59))).toBe('2026-07-20')
  })

  it('a las 04:00 ya es el día nuevo', () => {
    expect(claveDia(new Date(2026, 6, 21, 4, 0))).toBe('2026-07-21')
  })

  it('mediodía es el día natural', () => {
    expect(claveDia(new Date(2026, 6, 21, 12, 0))).toBe('2026-07-21')
  })

  it('cruza el borde de año: 1 de enero a las 02:00 es 31 de diciembre', () => {
    expect(claveDia(new Date(2026, 0, 1, 2, 0))).toBe('2025-12-31')
  })
})

describe('claveDia las noches del cambio de hora', () => {
  const zona = process.env.TZ
  beforeAll(() => { process.env.TZ = 'Europe/Madrid' })
  afterAll(() => {
    if (zona === undefined) delete process.env.TZ
    else process.env.TZ = zona
  })

  it('en marzo, a las 04:30 ya es domingo aunque la noche haya sido de tres horas', () => {
    expect(claveDia(new Date(2026, 2, 29, 4, 30))).toBe('2026-03-29')
    expect(claveDia(new Date(2026, 2, 29, 3, 30))).toBe('2026-03-28')
  })

  it('en octubre, a las 03:30 sigue siendo sábado aunque haya sido de cinco', () => {
    expect(claveDia(new Date(2026, 9, 25, 3, 30))).toBe('2026-10-24')
    expect(claveDia(new Date(2026, 9, 25, 4, 0))).toBe('2026-10-25')
  })
})

describe('claveSemana (semana ISO, lunes primer día)', () => {
  it('20 de julio de 2026 (lunes) es la semana 30', () => {
    expect(claveSemana('2026-07-20')).toBe('2026-W30')
  })

  it('toda la semana comparte clave', () => {
    expect(claveSemana('2026-07-26')).toBe('2026-W30') // domingo
    expect(claveSemana('2026-07-27')).toBe('2026-W31') // lunes siguiente
  })

  it('el 1 de enero de 2026 (jueves) es la W01 de 2026', () => {
    expect(claveSemana('2026-01-01')).toBe('2026-W01')
  })

  it('el 29 de diciembre de 2025 (lunes) ya pertenece a 2026-W01', () => {
    expect(claveSemana('2025-12-29')).toBe('2026-W01')
  })

  it('2026 tiene 53 semanas: el 31 de diciembre es 2026-W53', () => {
    expect(claveSemana('2026-12-31')).toBe('2026-W53')
  })

  it('el 1 de enero de 2027 (viernes) sigue en 2026-W53', () => {
    expect(claveSemana('2027-01-01')).toBe('2026-W53')
  })
})

describe('diaISO', () => {
  it('1 = lunes … 7 = domingo', () => {
    expect(diaISO('2026-07-20')).toBe(1)
    expect(diaISO('2026-07-23')).toBe(4)
    expect(diaISO('2026-07-26')).toBe(7)
  })
})

describe('diasEntre y sumarDias', () => {
  it('cuenta días con signo', () => {
    expect(diasEntre('2026-07-20', '2026-07-25')).toBe(5)
    expect(diasEntre('2026-07-25', '2026-07-20')).toBe(-5)
    expect(diasEntre('2026-07-20', '2026-07-20')).toBe(0)
  })

  it('atraviesa el cambio de hora sin desviarse (UTC interno)', () => {
    expect(diasEntre('2026-03-28', '2026-03-30')).toBe(2)
    expect(diasEntre('2026-10-24', '2026-10-26')).toBe(2)
  })

  it('sumarDias cruza mes y año', () => {
    expect(sumarDias('2026-07-31', 1)).toBe('2026-08-01')
    expect(sumarDias('2026-01-01', -1)).toBe('2025-12-31')
    expect(sumarDias('2026-07-20', 0)).toBe('2026-07-20')
    expect(sumarDias('2026-02-28', 1)).toBe('2026-03-01')
  })

  it('sumarDias y diasEntre son inversas', () => {
    const clave = '2026-07-20'
    expect(diasEntre(clave, sumarDias(clave, 45))).toBe(45)
  })
})

describe('formatearFecha', () => {
  it('formatea para UI en es-ES', () => {
    const hoy = '2026-08-01'
    expect(formatearFecha('2026-07-21', hoy)).toBe('21 jul')
    expect(formatearFecha('2026-01-05', hoy)).toBe('5 ene')
    expect(formatearFecha('2026-12-31', hoy)).toBe('31 dic')
  })

  it('lo que queda lejos lleva el año; lo de hace unas semanas, no, aunque haya cambiado el año', () => {
    expect(formatearFecha('2026-12-28', '2027-01-03')).toBe('28 dic')
    expect(formatearFecha('2025-12-28', '2026-12-29')).toBe('28 dic 2025')
    expect(formatearFechaConDia('2025-12-28', '2026-12-29')).toBe('dom, 28 dic 2025')
    establecerIdioma('en')
    expect(formatearFecha('2025-12-28', '2026-12-29')).toBe('Dec 28, 2025')
    establecerIdioma('es')
  })
})

describe('fechas para leer', () => {
  it('día de la semana y mes, en los dos idiomas', () => {
    expect(formatearFechaConDia('2026-12-28', '2026-12-29')).toBe('lun, 28 dic')
    expect(formatearMes('2026-12')).toBe('diciembre de 2026')
    establecerIdioma('en')
    expect(formatearFechaConDia('2026-12-28', '2026-12-29')).toBe('Mon, Dec 28')
    expect(formatearMes('2026-12')).toBe('December 2026')
    establecerIdioma('es')
  })
})
