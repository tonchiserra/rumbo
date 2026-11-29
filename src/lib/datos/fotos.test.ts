import { describe, expect, it } from 'vitest'
import { urlPublicaFoto } from './fotos'

describe('urlPublicaFoto', () => {
  it('arma la URL pública del bucket de fotos', () => {
    expect(urlPublicaFoto('https://abc.supabase.co', 'c1/foto.webp')).toBe(
      'https://abc.supabase.co/storage/v1/object/public/fotos-conductores/c1/foto.webp',
    )
  })

  it('tolera la barra final de la URL base y codifica cada tramo de la ruta', () => {
    expect(urlPublicaFoto('https://abc.supabase.co/', 'c1/mi foto.webp')).toBe(
      'https://abc.supabase.co/storage/v1/object/public/fotos-conductores/c1/mi%20foto.webp',
    )
  })
})
