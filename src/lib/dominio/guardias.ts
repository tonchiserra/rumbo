import { rangoTurno, type ConfigTurnos, type Franja, type Turno } from './turnos'

export function etiquetaFranja(franja: Franja): 'Día' | 'Noche' {
  return franja === 'dia' ? 'Día' : 'Noche'
}

export function buscarTurno<T extends Turno>(turnos: readonly T[], turno: Turno): T | null {
  return turnos.find((t) => t.fecha === turno.fecha && t.franja === turno.franja) ?? null
}

export type GuardiaProxima = { fecha: string; franja: Franja; inicio: string; fin: string }

/** Turnos de un conductor cuyo fin es posterior a `ahora` (spec 8.1: "próxima guardia"), ordenados por inicio. */
export function proximasGuardias(
  turnos: readonly (Turno & { conductorId: string })[],
  conductorId: string,
  ahora: Date,
  config: ConfigTurnos,
  limite: number,
): GuardiaProxima[] {
  return turnos
    .filter((turno) => turno.conductorId === conductorId)
    .map((turno) => {
      const { inicio, fin } = rangoTurno(turno, config)
      return { fecha: turno.fecha, franja: turno.franja, inicio: inicio.toISOString(), fin: fin.toISOString() }
    })
    .filter((guardia) => Date.parse(guardia.fin) > ahora.getTime())
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .slice(0, limite)
}
