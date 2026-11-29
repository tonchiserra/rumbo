export const SECCIONES = [
  { segmento: '', etiqueta: 'Inicio' },
  { segmento: 'guardias', etiqueta: 'Guardias' },
  { segmento: 'conductores', etiqueta: 'Conductores' },
  { segmento: 'viajes', etiqueta: 'Viajes' },
  { segmento: 'tarifas', etiqueta: 'Tarifas' },
] as const

export type Seccion = (typeof SECCIONES)[number]['segmento']

export function rutaSeccion(localidad: string, seccion: Seccion): string {
  return seccion ? `/${localidad}/${seccion}` : `/${localidad}`
}

/** Sección de la navegación inferior que corresponde a una ruta. Un perfil cuenta como "conductores". */
export function seccionActiva(ruta: string, localidad: string): Seccion | null {
  const partes = ruta.split('/').filter((parte) => parte.length > 0)
  if (partes[0] !== localidad) return null
  const segmento = partes[1] ?? ''
  return SECCIONES.find((seccion) => seccion.segmento === segmento)?.segmento ?? null
}
