/** Validates the `?servicio=` URL param against the catalog. Any other value means "all". */
export function serviceFromSearch(
  value: string | string[] | undefined,
  services: readonly { slug: string }[],
): string | null {
  if (typeof value !== 'string') return null
  return services.some((service) => service.slug === value) ? value : null
}

export function filterByService<T extends { services: readonly { slug: string }[] }>(
  drivers: readonly T[],
  service: string | null,
): T[] {
  if (!service) return [...drivers]
  return drivers.filter((driver) => driver.services.some((s) => s.slug === service))
}

export function servicesWithDrivers<S extends { slug: string }>(
  services: readonly S[],
  drivers: readonly { services: readonly { slug: string }[] }[],
): S[] {
  const offered = new Set(drivers.flatMap((driver) => driver.services.map((s) => s.slug)))
  return services.filter((service) => offered.has(service.slug))
}

/** "1 conductor", "9 conductores". */
export function driversText(count: number): string {
  return count === 1 ? '1 conductor' : `${count} conductores`
}
