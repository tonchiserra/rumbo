import { describe, expect, it } from 'vitest'
import { leerDestinoDesarrollo } from './destino-desarrollo.mjs'

const REF = 'abcdefghijklmnopqrst'
const OTRO_REF = 'zyxwvutsrqponmlkjihg'
const POOLER = `postgresql://postgres.${REF}:clave%40segura@aws-1-sa-east-1.pooler.supabase.com:5432/postgres`

describe('leerDestinoDesarrollo', () => {
  it('acepta la URL del pooler de sesión del proyecto de desarrollo', () => {
    const destino = leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: POOLER })
    expect(destino.ref).toBe(REF)
    expect(destino.password).toBe('clave@segura')
    expect(destino.connectionString).toBe(POOLER)
  })

  it('acepta la conexión directa db.<ref>.supabase.co', () => {
    const directa = `postgresql://postgres:clave@db.${REF}.supabase.co:5432/postgres`
    expect(leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: directa }).ref).toBe(REF)
  })

  it('quita los parámetros ssl de la URL para que no pisen la verificación del certificado', () => {
    const conSsl = `${POOLER}?sslmode=require&application_name=x`
    const destino = leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: conSsl })
    expect(destino.connectionString).not.toContain('sslmode')
    expect(destino.connectionString).toContain('application_name=x')
  })

  it('falla si falta el ref o tiene un formato inválido', () => {
    expect(() => leerDestinoDesarrollo({ SUPABASE_DB_URL_DESARROLLO: POOLER })).toThrow(/SUPABASE_REF_DESARROLLO/)
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: 'corto', SUPABASE_DB_URL_DESARROLLO: POOLER })).toThrow(
      /SUPABASE_REF_DESARROLLO/,
    )
  })

  it('falla si falta la URL o no es de Postgres', () => {
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF })).toThrow(/SUPABASE_DB_URL_DESARROLLO/)
    expect(() =>
      leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: 'https://ejemplo.com' }),
    ).toThrow(/Postgres/)
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: 'no es url' })).toThrow(
      /URL válida/,
    )
  })

  it('falla si la URL apunta a otro proyecto', () => {
    const otra = POOLER.replace(REF, OTRO_REF)
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: otra })).toThrow(
      /no corresponde/,
    )
  })

  it('se niega a usar el proyecto de producción', () => {
    expect(() =>
      leerDestinoDesarrollo({
        SUPABASE_REF_DESARROLLO: REF,
        SUPABASE_DB_URL_DESARROLLO: POOLER,
        SUPABASE_REF_PRODUCCION: REF,
      }),
    ).toThrow(/producción/)
  })

  it('ignora SUPABASE_REF_PRODUCCION vacío', () => {
    expect(
      leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: POOLER, SUPABASE_REF_PRODUCCION: '' })
        .ref,
    ).toBe(REF)
  })

  it('falla si la URL no tiene contraseña', () => {
    const sinClave = `postgresql://postgres.${REF}@aws-1-sa-east-1.pooler.supabase.com:5432/postgres`
    expect(() => leerDestinoDesarrollo({ SUPABASE_REF_DESARROLLO: REF, SUPABASE_DB_URL_DESARROLLO: sinClave })).toThrow(
      /contraseña/,
    )
  })
})
