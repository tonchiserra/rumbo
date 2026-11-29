import type { Tarifa } from '@/lib/dominio/tarifas'
import type { ConfigTurnos, Franja } from '@/lib/dominio/turnos'

export type Localidad = { id: string; slug: string; nombre: string; provincia: string; config: ConfigTurnos }

export type Servicio = { slug: string; nombre: string }

export type Vehiculo = { marca: string | null; modelo: string | null; color: string | null; lugares: number | null }

export type ConductorPublico = {
  id: string
  slug: string
  nombre: string
  fotoPath: string | null
  telefono: string
  whatsapp: string | null
  bio: string | null
  vehiculo: Vehiculo
  servicios: Servicio[]
}

/** Lo mínimo para mostrar a un conductor en una lista. Es lo que se pasa a los componentes de cliente. */
export type ConductorResumen = Pick<ConductorPublico, 'id' | 'slug' | 'nombre' | 'fotoPath' | 'telefono' | 'whatsapp'> & {
  vehiculo: string | null
}

export type TurnoPublico = {
  fecha: string
  franja: Franja
  conductorId: string
  nombre: string
  telefono: string
  whatsapp: string | null
  /** null si el perfil del conductor no es visible (spec 8.5). */
  slug: string | null
  fotoPath: string | null
}

export type Destino = { id: string; nombre: string }

export type TarifasLocalidad = { destinos: Destino[]; tarifas: Tarifa[] }

export type ViajePublico = {
  id: string
  origen: string
  destino: string
  saleAt: string
  lugaresTotal: number
  lugaresLibres: number
  precioPorPersona: number
  puntoEncuentro: string | null
  notas: string | null
  conductor: { nombre: string; slug: string; telefono: string; whatsapp: string | null }
}

export type Disponibilidad = { conductorId: string; hasta: string }
