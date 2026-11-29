/**
 * Columnas públicas de `conductores`. El rol anon tiene SELECT solo sobre estas (migración "seguridad"),
 * así que las lecturas anónimas listan columnas: nunca `select('*')`.
 * Van `as const` para que supabase-js infiera el tipo de cada fila.
 */
export const COLUMNAS_CONDUCTOR_PUBLICO =
  'id, slug, nombre, foto_path, telefono, whatsapp, bio, vehiculo_marca, vehiculo_modelo, vehiculo_color, vehiculo_lugares' as const

/** Conductor con sus servicios, a través de la tabla de relación. */
export const SELECCION_CONDUCTOR = `${COLUMNAS_CONDUCTOR_PUBLICO}, conductor_servicios(servicios(slug, nombre))` as const

/** `!inner` descarta el viaje si RLS oculta al conductor. */
export const SELECCION_VIAJE =
  'id, origen, destino, sale_at, lugares_total, lugares_libres, precio_por_persona, punto_encuentro, notas, conductores!inner(nombre, slug, telefono, whatsapp)' as const

export const COLUMNAS_LOCALIDAD = 'id, slug, nombre, provincia, zona_horaria, inicio_turno_dia, inicio_turno_noche' as const
