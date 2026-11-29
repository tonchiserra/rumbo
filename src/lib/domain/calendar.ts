import type { Turno } from './turnos'
import { aFechaIso, sumarDias } from './zona-horaria'

const FORMATO_MES = /^(\d{4})-(0[1-9]|1[0-2])$/

/** Mes con formato YYYY-MM (el `?mes=` de la URL). */
export function esMesValido(valor: unknown): valor is string {
  return typeof valor === 'string' && FORMATO_MES.test(valor)
}

function partesMes(mes: string): { anio: number; mes: number } {
  const coincidencia = FORMATO_MES.exec(mes)
  if (!coincidencia) throw new Error(`Mes inválido: ${mes}`)
  return { anio: Number(coincidencia[1]), mes: Number(coincidencia[2]) }
}

export function mesDeFecha(fechaIso: string): string {
  return fechaIso.slice(0, 7)
}

export function sumarMeses(mes: string, delta: number): string {
  const partes = partesMes(mes)
  const fecha = new Date(Date.UTC(partes.anio, partes.mes - 1 + delta, 1))
  return aFechaIso({ anio: fecha.getUTCFullYear(), mes: fecha.getUTCMonth() + 1, dia: 1 }).slice(0, 7)
}

export function rangoDelMes(mes: string): { desde: string; hasta: string } {
  const desde = `${mes}-01`
  return { desde, hasta: sumarDias(`${sumarMeses(mes, 1)}-01`, -1) }
}

/** "diciembre de 2026" */
export function nombreDelMes(mes: string): string {
  const partes = partesMes(mes)
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(partes.anio, partes.mes - 1, 1)),
  )
}

export type DiaAgenda<T> = { fecha: string; dia: number; turnos: { dia: T | null; noche: T | null } }

/** Un elemento por día del mes, con el turno de cada franja (o null si no está cargado). */
export function diasDelMes<T extends Turno>(mes: string, turnos: readonly T[]): DiaAgenda<T>[] {
  const { desde, hasta } = rangoDelMes(mes)
  const porClave = new Map(turnos.map((turno) => [`${turno.fecha}|${turno.franja}`, turno]))
  const dias: DiaAgenda<T>[] = []
  for (let fecha = desde, dia = 1; fecha <= hasta; fecha = sumarDias(fecha, 1), dia++) {
    dias.push({
      fecha,
      dia,
      turnos: { dia: porClave.get(`${fecha}|dia`) ?? null, noche: porClave.get(`${fecha}|noche`) ?? null },
    })
  }
  return dias
}
