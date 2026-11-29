export const BUCKET_FOTOS = 'fotos-conductores'

/** URL pública de una foto (el bucket es de lectura pública; ver la migración storage_fotos). */
export function urlPublicaFoto(supabaseUrl: string, fotoPath: string): string {
  const base = supabaseUrl.replace(/\/+$/, '')
  const ruta = fotoPath.split('/').map(encodeURIComponent).join('/')
  return `${base}/storage/v1/object/public/${BUCKET_FOTOS}/${ruta}`
}
