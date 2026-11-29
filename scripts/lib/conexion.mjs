import { readFileSync } from 'node:fs'
import pg from 'pg'
import { leerDestinoDesarrollo } from './destino-desarrollo.mjs'

// CA raíz de Supabase (pública). Se descarga del dashboard: ver supabase/certificados/LEEME.md.
const CERTIFICADO = new URL('../../supabase/certificados/prod-ca-2021.crt', import.meta.url)

/** Abre una conexión a la base de DESARROLLO verificando el certificado del servidor. */
export async function conectarDesarrollo() {
  const { connectionString } = leerDestinoDesarrollo(process.env)
  const cliente = new pg.Client({
    connectionString,
    ssl: { ca: readFileSync(CERTIFICADO, 'utf8'), rejectUnauthorized: true },
    application_name: 'transporte-scripts',
  })
  await cliente.connect()
  return cliente
}
