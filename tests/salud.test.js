import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sincronizarPasosSalud } from '../src/salud/sincronizarPasos.js'
import { pasosDelDia } from '../src/salud/salud.js'

// Un Apple Salud de mentira: { inicio en hora local: pasos }.
const Health = vi.hoisted(() => ({ queryAggregated: vi.fn() }))
vi.mock('@capgo/capacitor-health', () => ({ Health }))

const zona = process.env.TZ

beforeEach(() => {
  process.env.TZ = 'Europe/Madrid'
  vi.stubGlobal('window', { Capacitor: { isNativePlatform: () => true } })
})
afterEach(() => {
  if (zona === undefined) delete process.env.TZ
  else process.env.TZ = zona
  vi.unstubAllGlobals()
  vi.useRealTimers()
  Health.queryAggregated.mockReset()
})

const responder = (...valores) => Health.queryAggregated.mockResolvedValue({ samples: valores.map((value) => ({ value })) })
const horas = () => Health.queryAggregated.mock.calls.map(([{ startDate, endDate }]) => (new Date(endDate) - new Date(startDate)) / 3600000)

describe('pasos de un día desde Salud', () => {
  it('pide de las 04:00 a las 04:00, que es como corta el día la app', async () => {
    responder(4200.4)
    expect(await pasosDelDia('2026-12-29')).toBe(4200)
    const [{ startDate, endDate, dataType }] = Health.queryAggregated.mock.calls[0]
    expect(dataType).toBe('steps')
    expect(new Date(startDate)).toEqual(new Date(2026, 11, 29, 4))
    expect(new Date(endDate)).toEqual(new Date(2026, 11, 30, 4))
  })

  it('los días del cambio de hora tienen 23 y 25 horas', async () => {
    responder(1)
    await pasosDelDia('2026-03-28')
    await pasosDelDia('2026-10-24')
    expect(horas()).toEqual([23, 25])
  })

  it('suma si vienen en trozos, y sin permiso o sin datos no se inventa un cero', async () => {
    responder(1000, 2500)
    expect(await pasosDelDia('2026-12-29')).toBe(3500)
    responder()
    expect(await pasosDelDia('2026-12-29')).toBeNull()
    responder(0)
    expect(await pasosDelDia('2026-12-29')).toBeNull()
  })

  it('en la web no pregunta a nadie', async () => {
    vi.stubGlobal('window', {})
    expect(await pasosDelDia('2026-12-29')).toBeNull()
    expect(Health.queryAggregated).not.toHaveBeenCalled()
  })
})

describe('traerlos a la app', () => {
  const HOY_A_MANO = [{ fecha: '2026-12-29', pasos: 9000, fuente: 'manual' }]

  async function sincronizar(saludConectada) {
    vi.useFakeTimers({ now: new Date(2026, 11, 29, 20), toFake: ['Date'] })
    responder(6000)
    const eventos = []
    const estado = { perfil: {}, ajustes: { saludConectada }, pasos: HOY_A_MANO }
    await sincronizarPasosSalud(() => estado, (evento) => eventos.push(evento))
    return eventos
  }

  it('apunta ayer y hoy, y respeta lo escrito a mano si es más', async () => {
    expect(await sincronizar(true)).toEqual([{ tipo: 'pasos', fecha: '2026-12-28', pasos: 6000, fuente: 'auto' }])
  })

  it('sin haberlo conectado en Ajustes no hace nada', async () => {
    expect(await sincronizar(false)).toEqual([])
    expect(Health.queryAggregated).not.toHaveBeenCalled()
  })
})
