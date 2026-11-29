/**
 * Tags de caché (spec, sección 5). Las lecturas los declaran con cacheTag y las Server Actions
 * de los planes 3 y 4 los invalidan con updateTag / revalidateTag(tag, 'max').
 * Los de localidad usan el id (uuid), no el slug.
 */
export const tags = {
  localidades: () => 'localidades',
  servicios: () => 'servicios',
  conductores: (localidadId: string) => `conductores:${localidadId}`,
  conductor: (conductorId: string) => `conductor:${conductorId}`,
  guardias: (localidadId: string) => `guardias:${localidadId}`,
  tarifas: (localidadId: string) => `tarifas:${localidadId}`,
  viajes: (localidadId: string) => `viajes:${localidadId}`,
  disponibilidades: (localidadId: string) => `disponibilidades:${localidadId}`,
} as const
