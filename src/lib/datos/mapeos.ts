import { textoVehiculo } from '@/lib/dominio/formato'
import type { Tarifa } from '@/lib/dominio/tarifas'
import type { Franja } from '@/lib/dominio/turnos'
import type {
  ConductorPublico,
  ConductorResumen,
  Disponibilidad,
  Localidad,
  TurnoPublico,
  ViajePublico,
} from './tipos'

// Los tipos de fila describen lo que devuelve cada select de @/lib/datos/columnas.
// Los campos nullable aceptan null aunque el tipo generado diga string (pasa con las columnas de turnos_publicos).

export type FilaLocalidad = {
  id: string
  slug: string
  nombre: string
  provincia: string
  zona_horaria: string
  inicio_turno_dia: string
  inicio_turno_noche: string
}

export function aLocalidad(fila: FilaLocalidad): Localidad {
  return {
    id: fila.id,
    slug: fila.slug,
    nombre: fila.nombre,
    provincia: fila.provincia,
    config: {
      zonaHoraria: fila.zona_horaria,
      inicioTurnoDia: fila.inicio_turno_dia,
      inicioTurnoNoche: fila.inicio_turno_noche,
    },
  }
}

export type FilaConductor = {
  id: string
  slug: string
  nombre: string
  foto_path: string | null
  telefono: string
  whatsapp: string | null
  bio: string | null
  vehiculo_marca: string | null
  vehiculo_modelo: string | null
  vehiculo_color: string | null
  vehiculo_lugares: number | null
  conductor_servicios: { servicios: { slug: string; nombre: string } | null }[]
}

export function aConductorPublico(fila: FilaConductor): ConductorPublico {
  const servicios = fila.conductor_servicios
    .flatMap(({ servicios: servicio }) => (servicio ? [{ slug: servicio.slug, nombre: servicio.nombre }] : []))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  return {
    id: fila.id,
    slug: fila.slug,
    nombre: fila.nombre,
    fotoPath: fila.foto_path,
    telefono: fila.telefono,
    whatsapp: fila.whatsapp,
    bio: fila.bio,
    vehiculo: {
      marca: fila.vehiculo_marca,
      modelo: fila.vehiculo_modelo,
      color: fila.vehiculo_color,
      lugares: fila.vehiculo_lugares,
    },
    servicios,
  }
}

export function resumirConductor(conductor: ConductorPublico): ConductorResumen {
  return {
    id: conductor.id,
    slug: conductor.slug,
    nombre: conductor.nombre,
    fotoPath: conductor.fotoPath,
    telefono: conductor.telefono,
    whatsapp: conductor.whatsapp,
    vehiculo: textoVehiculo(conductor.vehiculo),
  }
}

export type FilaTurnoPublico = {
  fecha: string
  franja: Franja
  conductor_id: string
  nombre: string
  telefono: string
  whatsapp: string | null
  slug: string | null
  foto_path: string | null
}

export function aTurnoPublico(fila: FilaTurnoPublico): TurnoPublico {
  return {
    fecha: fila.fecha,
    franja: fila.franja,
    conductorId: fila.conductor_id,
    nombre: fila.nombre,
    telefono: fila.telefono,
    whatsapp: fila.whatsapp,
    slug: fila.slug,
    fotoPath: fila.foto_path,
  }
}

export type FilaTarifa = { destino_id: string; conductor_id: string | null; precio: number; actualizado_at: string }

export function aTarifa(fila: FilaTarifa): Tarifa {
  return {
    destinoId: fila.destino_id,
    conductorId: fila.conductor_id,
    precio: fila.precio,
    actualizadoAt: fila.actualizado_at,
  }
}

export type FilaViaje = {
  id: string
  origen: string
  destino: string
  sale_at: string
  lugares_total: number
  lugares_libres: number
  precio_por_persona: number
  punto_encuentro: string | null
  notas: string | null
  conductores: { nombre: string; slug: string; telefono: string; whatsapp: string | null }
}

export function aViajePublico(fila: FilaViaje): ViajePublico {
  return {
    id: fila.id,
    origen: fila.origen,
    destino: fila.destino,
    saleAt: fila.sale_at,
    lugaresTotal: fila.lugares_total,
    lugaresLibres: fila.lugares_libres,
    precioPorPersona: fila.precio_por_persona,
    puntoEncuentro: fila.punto_encuentro,
    notas: fila.notas,
    conductor: {
      nombre: fila.conductores.nombre,
      slug: fila.conductores.slug,
      telefono: fila.conductores.telefono,
      whatsapp: fila.conductores.whatsapp,
    },
  }
}

export type FilaDisponibilidad = { conductor_id: string; hasta: string }

export function aDisponibilidad(fila: FilaDisponibilidad): Disponibilidad {
  return { conductorId: fila.conductor_id, hasta: fila.hasta }
}
