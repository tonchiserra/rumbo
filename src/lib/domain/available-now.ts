import { estaDisponible } from './disponibilidad'

/** conductorId → hasta (ISO). Estado de "Disponibles ahora" en el navegador. */
export type MapaDisponibles = Readonly<Record<string, string>>

export type CambioDisponibilidad =
  | { tipo: 'alta'; conductorId: string; hasta: string }
  | { tipo: 'baja'; conductorId: string }

/** Lo que usamos de un evento postgres_changes de Realtime. */
export type EventoRealtime = { eventType: string; new: Record<string, unknown>; old: Record<string, unknown> }

export function mapaDesde(disponibilidades: readonly { conductorId: string; hasta: string }[]): MapaDisponibles {
  return Object.fromEntries(disponibilidades.map((d) => [d.conductorId, d.hasta]))
}

function textoNoVacio(valor: unknown): string | null {
  return typeof valor === 'string' && valor.length > 0 ? valor : null
}

export function interpretarEvento(evento: EventoRealtime): CambioDisponibilidad | null {
  if (evento.eventType === 'DELETE') {
    const conductorId = textoNoVacio(evento.old.conductor_id)
    return conductorId ? { tipo: 'baja', conductorId } : null
  }
  if (evento.eventType === 'INSERT' || evento.eventType === 'UPDATE') {
    const conductorId = textoNoVacio(evento.new.conductor_id)
    const hasta = textoNoVacio(evento.new.hasta)
    if (!conductorId || !hasta || !Number.isFinite(Date.parse(hasta))) return null
    return { tipo: 'alta', conductorId, hasta }
  }
  return null
}

export function aplicarCambio(mapa: MapaDisponibles, cambio: CambioDisponibilidad): MapaDisponibles {
  if (cambio.tipo === 'alta') return { ...mapa, [cambio.conductorId]: cambio.hasta }
  if (!(cambio.conductorId in mapa)) return mapa
  return Object.fromEntries(Object.entries(mapa).filter(([conductorId]) => conductorId !== cambio.conductorId))
}

export function idsVigentes(mapa: MapaDisponibles, ahoraMs: number): string[] {
  const ahora = new Date(ahoraMs)
  return Object.entries(mapa)
    .filter(([, hasta]) => estaDisponible(hasta, ahora))
    .map(([conductorId]) => conductorId)
}

/** Milisegundos hasta el próximo vencimiento futuro, o null si no queda ninguno. */
export function msHastaProximoVencimiento(mapa: MapaDisponibles, ahoraMs: number): number | null {
  const futuros = Object.values(mapa)
    .map((hasta) => Date.parse(hasta))
    .filter((instante) => Number.isFinite(instante) && instante > ahoraMs)
  return futuros.length > 0 ? Math.min(...futuros) - ahoraMs : null
}
