// Valida que los scripts hablen SOLO con el proyecto de desarrollo en la nube.
// Producción nunca recibe seed ni tests pgTAP.

const FORMATO_REF = /^[a-z]{20}$/
const HOST_DIRECTO = /^db\.([a-z]{20})\.supabase\.co$/
const PARAMETROS_SSL = ['ssl', 'sslmode', 'sslrootcert', 'sslcert', 'sslkey']

/**
 * @param {Record<string, string | undefined>} env
 * @returns {{ ref: string, connectionString: string, password: string }}
 */
export function leerDestinoDesarrollo(env) {
  const ref = env.SUPABASE_REF_DESARROLLO
  if (!ref || !FORMATO_REF.test(ref)) {
    throw new Error('Falta SUPABASE_REF_DESARROLLO (20 letras minúsculas) en .env.db')
  }
  const refProduccion = env.SUPABASE_REF_PRODUCCION
  if (refProduccion && refProduccion === ref) {
    throw new Error('SUPABASE_REF_DESARROLLO no puede ser el proyecto de producción')
  }

  const crudo = env.SUPABASE_DB_URL_DESARROLLO
  if (!crudo) throw new Error('Falta SUPABASE_DB_URL_DESARROLLO en .env.db')
  if (refProduccion && crudo.includes(refProduccion)) {
    throw new Error('SUPABASE_DB_URL_DESARROLLO apunta al proyecto de producción')
  }

  let url
  try {
    url = new URL(crudo)
  } catch {
    throw new Error('SUPABASE_DB_URL_DESARROLLO no es una URL válida')
  }
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new Error('SUPABASE_DB_URL_DESARROLLO debe ser una URL de Postgres (postgresql://...)')
  }

  const usuario = decodeURIComponent(url.username)
  const refDeLaUrl = usuario.startsWith('postgres.')
    ? usuario.slice('postgres.'.length)
    : HOST_DIRECTO.exec(url.hostname)?.[1]
  if (refDeLaUrl !== ref) {
    throw new Error('SUPABASE_DB_URL_DESARROLLO no corresponde al proyecto SUPABASE_REF_DESARROLLO')
  }
  if (!url.password) throw new Error('SUPABASE_DB_URL_DESARROLLO no tiene contraseña')

  // Si la URL trae sslmode, pg lo usa en lugar del objeto `ssl` con la CA (y "require" no verifica nada).
  for (const parametro of PARAMETROS_SSL) url.searchParams.delete(parametro)

  return { ref, connectionString: url.toString(), password: decodeURIComponent(url.password) }
}
