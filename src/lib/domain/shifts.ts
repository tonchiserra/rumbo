import { aFechaIso, instanteDesdeLocal, partesLocales, sumarDias } from './zona-horaria'

export type Franja = 'dia' | 'noche'
export type Turno = { fecha: string; franja: Franja }
export type ConfigTurnos = {
  zonaHoraria: string
  /** 'HH:MM' o 'HH:MM:SS' (Postgres devuelve `time` con segundos). */
  inicioTurnoDia: string
  inicioTurnoNoche: string
}

export function minutosDesdeHora(hora: string): number {
  const coincidencia = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(hora)
  if (!coincidencia) throw new Error(`Hora inválida: ${hora}`)
  const horas = Number(coincidencia[1])
  const minutos = Number(coincidencia[2])
  if (horas > 23 || minutos > 59) throw new Error(`Hora inválida: ${hora}`)
  return horas * 60 + minutos
}

/**
 * Turno de guardia vigente en un instante (spec 8.1):
 * - antes del inicio del día, es la noche de la fecha anterior;
 * - entre el inicio del día y el de la noche, es el día;
 * - desde el inicio de la noche, es la noche de hoy.
 */
export function turnoActual(ahora: Date, config: ConfigTurnos): Turno {
  const local = partesLocales(ahora, config.zonaHoraria)
  const minutos = local.hora * 60 + local.minuto
  const hoy = aFechaIso(local)
  if (minutos < minutosDesdeHora(config.inicioTurnoDia)) {
    return { fecha: sumarDias(hoy, -1), franja: 'noche' }
  }
  if (minutos < minutosDesdeHora(config.inicioTurnoNoche)) {
    return { fecha: hoy, franja: 'dia' }
  }
  return { fecha: hoy, franja: 'noche' }
}

export function rangoTurno(turno: Turno, config: ConfigTurnos): { inicio: Date; fin: Date } {
  const inicioDia = minutosDesdeHora(config.inicioTurnoDia)
  const inicioNoche = minutosDesdeHora(config.inicioTurnoNoche)
  if (turno.franja === 'dia') {
    return {
      inicio: instanteDesdeLocal(turno.fecha, inicioDia, config.zonaHoraria),
      fin: instanteDesdeLocal(turno.fecha, inicioNoche, config.zonaHoraria),
    }
  }
  return {
    inicio: instanteDesdeLocal(turno.fecha, inicioNoche, config.zonaHoraria),
    fin: instanteDesdeLocal(sumarDias(turno.fecha, 1), inicioDia, config.zonaHoraria),
  }
}

export function siguienteTurno(turno: Turno): Turno {
  return turno.franja === 'dia'
    ? { fecha: turno.fecha, franja: 'noche' }
    : { fecha: sumarDias(turno.fecha, 1), franja: 'dia' }
}

export function proximoCambioDeTurno(ahora: Date, config: ConfigTurnos): Date {
  return rangoTurno(turnoActual(ahora, config), config).fin
}
