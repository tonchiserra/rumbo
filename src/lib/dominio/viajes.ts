import { aFechaIso, partesLocales } from './zona-horaria'

/** Viajes que todavía no salieron, del más próximo al más lejano (spec 8.4). */
export function viajesVigentes<T extends { saleAt: string }>(viajes: readonly T[], ahora: Date): T[] {
  return viajes
    .filter((viaje) => Date.parse(viaje.saleAt) > ahora.getTime())
    .sort((a, b) => Date.parse(a.saleAt) - Date.parse(b.saleAt))
}

/** Agrupa viajes YA ORDENADOS por la fecha local de salida. */
export function agruparPorDia<T extends { saleAt: string }>(
  viajes: readonly T[],
  zona: string,
): { fecha: string; viajes: T[] }[] {
  const grupos: { fecha: string; viajes: T[] }[] = []
  for (const viaje of viajes) {
    const fecha = aFechaIso(partesLocales(new Date(viaje.saleAt), zona))
    const ultimo = grupos.at(-1)
    if (ultimo?.fecha === fecha) ultimo.viajes.push(viaje)
    else grupos.push({ fecha, viajes: [viaje] })
  }
  return grupos
}

export function textoLugares(libres: number): string {
  if (libres <= 0) return 'Completo'
  return libres === 1 ? '1 lugar libre' : `${libres} lugares libres`
}

export const MAXIMO_LUGARES_POR_RESERVA = 4

export function opcionesLugares(libres: number, maximo: number = MAXIMO_LUGARES_POR_RESERVA): number[] {
  return Array.from({ length: Math.max(0, Math.min(libres, maximo)) }, (_, indice) => indice + 1)
}
