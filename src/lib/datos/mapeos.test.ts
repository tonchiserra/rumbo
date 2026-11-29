import { describe, expect, it } from 'vitest'
import {
  aConductorPublico,
  aDisponibilidad,
  aLocalidad,
  aTarifa,
  aTurnoPublico,
  aViajePublico,
  resumirConductor,
  type FilaConductor,
} from './mapeos'

const FILA_CONDUCTOR: FilaConductor = {
  id: 'c1',
  slug: 'ana-perez',
  nombre: 'Ana Pérez',
  foto_path: null,
  telefono: '+5493476000101',
  whatsapp: null,
  bio: 'Viajes en el pueblo.',
  vehiculo_marca: 'Toyota',
  vehiculo_modelo: 'Etios',
  vehiculo_color: 'Gris',
  vehiculo_lugares: 4,
  conductor_servicios: [
    { servicios: { slug: 'larga-distancia', nombre: 'Larga distancia' } },
    { servicios: { slug: 'dentro-del-pueblo', nombre: 'Dentro del pueblo' } },
    { servicios: null },
  ],
}

describe('aLocalidad', () => {
  it('agrupa la configuración de turnos', () => {
    expect(
      aLocalidad({
        id: 'l1',
        slug: 'totoras',
        nombre: 'Totoras',
        provincia: 'Santa Fe',
        zona_horaria: 'America/Argentina/Buenos_Aires',
        inicio_turno_dia: '06:00:00',
        inicio_turno_noche: '22:00:00',
      }),
    ).toEqual({
      id: 'l1',
      slug: 'totoras',
      nombre: 'Totoras',
      provincia: 'Santa Fe',
      config: { zonaHoraria: 'America/Argentina/Buenos_Aires', inicioTurnoDia: '06:00:00', inicioTurnoNoche: '22:00:00' },
    })
  })
})

describe('aConductorPublico', () => {
  it('pasa a camelCase, agrupa el vehículo y ordena los servicios por nombre', () => {
    expect(aConductorPublico(FILA_CONDUCTOR)).toEqual({
      id: 'c1',
      slug: 'ana-perez',
      nombre: 'Ana Pérez',
      fotoPath: null,
      telefono: '+5493476000101',
      whatsapp: null,
      bio: 'Viajes en el pueblo.',
      vehiculo: { marca: 'Toyota', modelo: 'Etios', color: 'Gris', lugares: 4 },
      servicios: [
        { slug: 'dentro-del-pueblo', nombre: 'Dentro del pueblo' },
        { slug: 'larga-distancia', nombre: 'Larga distancia' },
      ],
    })
  })
})

describe('resumirConductor', () => {
  it('deja solo lo necesario para una lista, con el vehículo como texto', () => {
    expect(resumirConductor(aConductorPublico(FILA_CONDUCTOR))).toEqual({
      id: 'c1',
      slug: 'ana-perez',
      nombre: 'Ana Pérez',
      fotoPath: null,
      telefono: '+5493476000101',
      whatsapp: null,
      vehiculo: 'Toyota Etios · Gris · 4 lugares',
    })
  })
})

describe('aTurnoPublico', () => {
  it('mantiene slug y foto en null cuando el perfil no es visible', () => {
    expect(
      aTurnoPublico({
        fecha: '2026-12-01',
        franja: 'noche',
        conductor_id: 'c9',
        nombre: 'Iván Molina',
        telefono: '+5493476000109',
        whatsapp: null,
        slug: null,
        foto_path: null,
      }),
    ).toEqual({
      fecha: '2026-12-01',
      franja: 'noche',
      conductorId: 'c9',
      nombre: 'Iván Molina',
      telefono: '+5493476000109',
      whatsapp: null,
      slug: null,
      fotoPath: null,
    })
  })
})

describe('aTarifa', () => {
  it('pasa a camelCase', () => {
    expect(aTarifa({ destino_id: 'd1', conductor_id: null, precio: 45000, actualizado_at: '2026-11-01T00:00:00+00:00' })).toEqual({
      destinoId: 'd1',
      conductorId: null,
      precio: 45000,
      actualizadoAt: '2026-11-01T00:00:00+00:00',
    })
  })
})

describe('aViajePublico', () => {
  it('pasa a camelCase y deja los datos del conductor anidados', () => {
    expect(
      aViajePublico({
        id: 'v1',
        origen: 'Totoras',
        destino: 'Rosario',
        sale_at: '2026-12-02T10:00:00+00:00',
        lugares_total: 5,
        lugares_libres: 4,
        precio_por_persona: 12000,
        punto_encuentro: 'Plaza San Martín',
        notas: null,
        conductores: { nombre: 'Bruno Gómez', slug: 'bruno-gomez', telefono: '+5493476000102', whatsapp: null },
      }),
    ).toEqual({
      id: 'v1',
      origen: 'Totoras',
      destino: 'Rosario',
      saleAt: '2026-12-02T10:00:00+00:00',
      lugaresTotal: 5,
      lugaresLibres: 4,
      precioPorPersona: 12000,
      puntoEncuentro: 'Plaza San Martín',
      notas: null,
      conductor: { nombre: 'Bruno Gómez', slug: 'bruno-gomez', telefono: '+5493476000102', whatsapp: null },
    })
  })
})

describe('aDisponibilidad', () => {
  it('pasa a camelCase', () => {
    expect(aDisponibilidad({ conductor_id: 'c1', hasta: '2026-12-01T18:00:00+00:00' })).toEqual({
      conductorId: 'c1',
      hasta: '2026-12-01T18:00:00+00:00',
    })
  })
})
