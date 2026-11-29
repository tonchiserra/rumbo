export type FechaLocal = { anio: number; mes: number; dia: number }
export type PartesLocales = FechaLocal & { hora: number; minuto: number }

const formateadores = new Map<string, Intl.DateTimeFormat>()

function formateadorPartes(zona: string): Intl.DateTimeFormat {
  let formateador = formateadores.get(zona)
  if (!formateador) {
    formateador = new Intl.DateTimeFormat('en-CA', {
      timeZone: zona,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    formateadores.set(zona, formateador)
  }
  return formateador
}

/** Fecha y hora "de reloj" de un instante en una zona horaria. */
export function partesLocales(instante: Date, zona: string): PartesLocales {
  const partes = formateadorPartes(zona).formatToParts(instante)
  const valor = (tipo: Intl.DateTimeFormatPartTypes): number => {
    const parte = partes.find((p) => p.type === tipo)
    if (!parte) throw new Error(`Falta la parte "${tipo}" al formatear la fecha`)
    return Number(parte.value)
  }
  return {
    anio: valor('year'),
    mes: valor('month'),
    dia: valor('day'),
    hora: valor('hour'),
    minuto: valor('minute'),
  }
}

export function aFechaIso({ anio, mes, dia }: FechaLocal): string {
  return `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

export function desdeFechaIso(fechaIso: string): FechaLocal {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaIso)
  if (!coincidencia) throw new Error(`Fecha inválida: ${fechaIso}`)
  return { anio: Number(coincidencia[1]), mes: Number(coincidencia[2]), dia: Number(coincidencia[3]) }
}

export function sumarDias(fechaIso: string, dias: number): string {
  const { anio, mes, dia } = desdeFechaIso(fechaIso)
  const fecha = new Date(Date.UTC(anio, mes - 1, dia + dias))
  return aFechaIso({ anio: fecha.getUTCFullYear(), mes: fecha.getUTCMonth() + 1, dia: fecha.getUTCDate() })
}

/** Diferencia en minutos entre la zona y UTC en ese instante (Argentina: -180). */
export function offsetMinutos(instante: Date, zona: string): number {
  const nombre = new Intl.DateTimeFormat('en-US', { timeZone: zona, timeZoneName: 'longOffset' })
    .formatToParts(instante)
    .find((p) => p.type === 'timeZoneName')?.value
  if (!nombre || nombre === 'GMT') return 0
  const coincidencia = /^GMT([+-])(\d{2}):(\d{2})$/.exec(nombre)
  if (!coincidencia) throw new Error(`Offset no reconocido: ${nombre}`)
  const signo = coincidencia[1] === '-' ? -1 : 1
  return signo * (Number(coincidencia[2]) * 60 + Number(coincidencia[3]))
}

/** Instante UTC que corresponde a una fecha y una hora "de reloj" (en minutos desde las 00:00) en una zona. */
export function instanteDesdeLocal(fechaIso: string, minutosDelDia: number, zona: string): Date {
  const { anio, mes, dia } = desdeFechaIso(fechaIso)
  const comoSiFueraUtc = Date.UTC(anio, mes - 1, dia, 0, minutosDelDia)
  const aproximado = comoSiFueraUtc - offsetMinutos(new Date(comoSiFueraUtc), zona) * 60_000
  // Segunda pasada: corrige si el offset cambia entre la aproximación y el resultado (horario de verano).
  const corregido = comoSiFueraUtc - offsetMinutos(new Date(aproximado), zona) * 60_000
  return new Date(corregido)
}
