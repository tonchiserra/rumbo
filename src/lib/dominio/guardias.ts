import type { Franja, Turno } from './turnos'

export function etiquetaFranja(franja: Franja): 'Día' | 'Noche' {
  return franja === 'dia' ? 'Día' : 'Noche'
}

export function buscarTurno<T extends Turno>(turnos: readonly T[], turno: Turno): T | null {
  return turnos.find((t) => t.fecha === turno.fecha && t.franja === turno.franja) ?? null
}
