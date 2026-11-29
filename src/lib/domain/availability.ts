import { proximoCambioDeTurno, type ConfigTurnos } from './turnos'

export const OPCIONES_DISPONIBILIDAD = ['1h', '2h', '4h', 'hasta-cambio'] as const
export type OpcionDisponibilidad = (typeof OPCIONES_DISPONIBILIDAD)[number]

export const MAXIMO_DISPONIBILIDAD_MS = 12 * 60 * 60 * 1000
const HORA_MS = 60 * 60 * 1000

/** Hasta cuándo queda disponible un conductor según la opción elegida (spec 8.2). Máximo 12 h. */
export function calcularDisponibleHasta(opcion: OpcionDisponibilidad, ahora: Date, config: ConfigTurnos): Date {
  const inicio = ahora.getTime()
  let hasta: number
  switch (opcion) {
    case '1h':
      hasta = inicio + HORA_MS
      break
    case '2h':
      hasta = inicio + 2 * HORA_MS
      break
    case '4h':
      hasta = inicio + 4 * HORA_MS
      break
    case 'hasta-cambio':
      hasta = proximoCambioDeTurno(ahora, config).getTime()
      break
  }
  return new Date(Math.min(hasta, inicio + MAXIMO_DISPONIBILIDAD_MS))
}

export function estaDisponible(hasta: Date | string | null, ahora: Date): boolean {
  if (hasta === null) return false
  const instante = typeof hasta === 'string' ? Date.parse(hasta) : hasta.getTime()
  return Number.isFinite(instante) && instante > ahora.getTime()
}
