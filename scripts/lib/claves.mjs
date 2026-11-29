// La app solo usa la clave publicable. Nunca se escribe una clave secreta en ningún archivo.

/**
 * @param {unknown} datos salida JSON de `supabase projects api-keys`
 * @returns {string}
 */
export function elegirClavePublicable(datos) {
  const lista = Array.isArray(datos) ? datos : Array.isArray(datos?.keys) ? datos.keys : []
  const clave = lista
    .map((item) => item?.api_key)
    .find((valor) => typeof valor === 'string' && valor.startsWith('sb_publishable_'))
  if (!clave) throw new Error('No se encontró la clave publicable (sb_publishable_...) del proyecto')
  return clave
}
