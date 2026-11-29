import { describe, expect, it } from 'vitest'
import { filtrarPorServicio, servicioDesdeBusqueda, serviciosConConductores } from './directorio'

const SERVICIOS = [
  { slug: 'aeropuerto', nombre: 'Aeropuerto' },
  { slug: 'mascotas', nombre: 'Acepta mascotas' },
  { slug: 'accesible', nombre: 'Accesible' },
]
const CONDUCTORES = [
  { nombre: 'Ana', servicios: [{ slug: 'aeropuerto' }] },
  { nombre: 'Bruno', servicios: [{ slug: 'aeropuerto' }, { slug: 'mascotas' }] },
  { nombre: 'Carla', servicios: [] },
]

describe('servicioDesdeBusqueda', () => {
  it('acepta un servicio que existe', () => {
    expect(servicioDesdeBusqueda('mascotas', SERVICIOS)).toBe('mascotas')
  })

  it('descarta valores ausentes, repetidos o desconocidos', () => {
    expect(servicioDesdeBusqueda(undefined, SERVICIOS)).toBeNull()
    expect(servicioDesdeBusqueda(['mascotas', 'aeropuerto'], SERVICIOS)).toBeNull()
    expect(servicioDesdeBusqueda('inventado', SERVICIOS)).toBeNull()
  })
})

describe('filtrarPorServicio', () => {
  it('sin servicio devuelve todos', () => {
    expect(filtrarPorServicio(CONDUCTORES, null)).toHaveLength(3)
  })

  it('deja solo a quienes ofrecen el servicio', () => {
    expect(filtrarPorServicio(CONDUCTORES, 'mascotas').map((c) => c.nombre)).toEqual(['Bruno'])
  })
})

describe('serviciosConConductores', () => {
  it('ofrece solo los servicios que tiene al menos un conductor, en el mismo orden', () => {
    expect(serviciosConConductores(SERVICIOS, CONDUCTORES).map((s) => s.slug)).toEqual(['aeropuerto', 'mascotas'])
  })
})
