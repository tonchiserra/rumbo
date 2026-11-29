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

/** "Actualizado hoy", "Actualizado ayer", "Actualizado hace 12 días" (spec 8.3). */
export function textoAntiguedad(dias: number): string {
  if (dias <= 0) return 'Actualizado hoy'
  if (dias === 1) return 'Actualizado ayer'
  return `Actualizado hace ${dias} días`
}

/** "Toyota Etios · Gris · 4 lugares". null si no hay ningún dato del vehículo. */
export function textoVehiculo({
  marca,
  modelo,
  color,
  lugares,
}: {
  marca: string | null
  modelo: string | null
  color: string | null
  lugares: number | null
}): string | null {
  const partes = [
    [marca, modelo].filter((parte): parte is string => Boolean(parte)).join(' '),
    color ?? '',
    lugares ? (lugares === 1 ? '1 lugar' : `${lugares} lugares`) : '',
  ].filter((parte) => parte.length > 0)
  return partes.length > 0 ? partes.join(' · ') : null
}

/** Primera letra del primer y del último nombre: "Ana María Pérez" → "AP". */
export function iniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter((palabra) => palabra.length > 0)
  const primera = palabras[0]?.charAt(0) ?? ''
  const ultima = palabras.length > 1 ? (palabras.at(-1)?.charAt(0) ?? '') : ''
  return `${primera}${ultima}`.toLocaleUpperCase('es-AR')
}

export function capitalizar(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es-AR') + texto.slice(1)
}
