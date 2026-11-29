// Vuelve a cargar los datos FICTICIOS de supabase/seed.sql en la base de DESARROLLO.
// El seed vacía las tablas de datos y vuelve a insertar todo en una sola transacción.
import { readFileSync } from 'node:fs'
import { conectarDesarrollo } from './lib/conexion.mjs'

const sql = readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8')
const cliente = await conectarDesarrollo()
try {
  await cliente.query(sql)
  const { rows } = await cliente.query(
    `select (select count(*) from public.conductores)::int as conductores,
            (select count(*) from public.turnos_guardia)::int as turnos,
            (select count(*) from public.disponibilidades)::int as disponibles`,
  )
  const [conteo] = rows
  console.log(
    `Datos ficticios cargados: ${conteo.conductores} conductores, ${conteo.turnos} turnos, ${conteo.disponibles} disponibles.`,
  )
} catch (error) {
  await cliente.query('rollback').catch(() => {})
  console.error(`No se pudo sembrar: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
} finally {
  await cliente.end()
}
