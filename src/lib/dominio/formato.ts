const formateadorPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function formatearPrecio(pesos: number): string {
  return formateadorPrecio.format(pesos)
}

/** "jueves 12 de noviembre" */
export function fechaLarga(instante: Date, zona: string): string {
  const partes = new Intl.DateTimeFormat('es-AR', {
    timeZone: zona,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).formatToParts(instante)
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)?.value ?? ''
  return `${valor('weekday')} ${valor('day')} de ${valor('month')}`
}

/** "07:00" */
export function horaCorta(instante: Date, zona: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: zona,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instante)
}
