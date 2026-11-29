import { describe, expect, it } from 'vitest'
import { leerEnvPublico } from './env'

const valido = {
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_ABCDEFGHIJKLMNOPQRSTUV',
}

describe('leerEnvPublico', () => {
  it('acepta variables válidas', () => {
    expect(leerEnvPublico(valido)).toEqual(valido)
  })

  it('falla nombrando la variable faltante', () => {
    expect(() => leerEnvPublico({ ...valido, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined })).toThrow(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    )
  })

  it('falla si la URL no es válida', () => {
    expect(() => leerEnvPublico({ ...valido, NEXT_PUBLIC_SUPABASE_URL: 'no-es-url' })).toThrow('NEXT_PUBLIC_SUPABASE_URL')
  })
})
