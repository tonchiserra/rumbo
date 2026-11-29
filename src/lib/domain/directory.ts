/** Valida el `?servicio=` de la URL contra el catálogo. Cualquier otro valor equivale a "todos". */
export function servicioDesdeBusqueda(
  valor: string | string[] | undefined,
  servicios: readonly { slug: string }[],
): string | null {
  if (typeof valor !== 'string') return null
  return servicios.some((servicio) => servicio.slug === valor) ? valor : null
}

export function filtrarPorServicio<T extends { servicios: readonly { slug: string }[] }>(
  conductores: readonly T[],
  servicio: string | null,
): T[] {
  if (!servicio) return [...conductores]
  return conductores.filter((conductor) => conductor.servicios.some((s) => s.slug === servicio))
}

export function serviciosConConductores<S extends { slug: string }>(
  servicios: readonly S[],
  conductores: readonly { servicios: readonly { slug: string }[] }[],
): S[] {
  const ofrecidos = new Set(conductores.flatMap((conductor) => conductor.servicios.map((s) => s.slug)))
  return servicios.filter((servicio) => ofrecidos.has(servicio.slug))
}
