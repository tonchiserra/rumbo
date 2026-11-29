import { describe, expect, it } from 'vitest'
import { tags } from './tags'

// Los planes 3 y 4 invalidan estos mismos tags desde las Server Actions: cambiar un nombre acá es un cambio de contrato.
describe('tags', () => {
  it('arma los tags por localidad y por entidad', () => {
    expect(tags.localidades()).toBe('localidades')
    expect(tags.servicios()).toBe('servicios')
    expect(tags.conductores('loc-1')).toBe('conductores:loc-1')
    expect(tags.conductor('con-1')).toBe('conductor:con-1')
    expect(tags.guardias('loc-1')).toBe('guardias:loc-1')
    expect(tags.tarifas('loc-1')).toBe('tarifas:loc-1')
    expect(tags.viajes('loc-1')).toBe('viajes:loc-1')
    expect(tags.disponibilidades('loc-1')).toBe('disponibilidades:loc-1')
  })
})
