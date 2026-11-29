// Corre los tests pgTAP de supabase/tests contra la base de DESARROLLO en la nube.
// Uso: pnpm db:test [filtro...]   (ej.: pnpm db:test 02 04)
import { readdirSync, readFileSync } from 'node:fs'
import { conectarDesarrollo } from './lib/conexion.mjs'
import { analizarTap, extraerLineasTap, verificarAislamiento } from './lib/tap.mjs'

const DIRECTORIO = new URL('../supabase/tests/', import.meta.url)
const filtros = process.argv.slice(2)

const archivos = readdirSync(DIRECTORIO)
  .filter((archivo) => archivo.endsWith('_test.sql'))
  .filter((archivo) => filtros.length === 0 || filtros.some((filtro) => archivo.includes(filtro)))
  .sort()

if (archivos.length === 0) {
  console.error('No hay archivos de test que coincidan.')
  process.exit(1)
}

let totalPasaron = 0
let archivosConFallas = 0

for (const archivo of archivos) {
  const sql = readFileSync(new URL(archivo, DIRECTORIO), 'utf8')
  const problema = verificarAislamiento(sql)
  if (problema) {
    archivosConFallas++
    console.error(`✗ ${archivo}: ${problema}`)
    continue
  }

  const cliente = await conectarDesarrollo()
  try {
    const resumen = analizarTap(extraerLineasTap(await cliente.query(sql)))
    totalPasaron += resumen.pasaron
    if (resumen.ok) {
      console.log(`✓ ${archivo}: ${resumen.pasaron}/${resumen.plan}`)
    } else {
      archivosConFallas++
      console.error(`✗ ${archivo}: ${resumen.pasaron}/${resumen.plan ?? '?'}`)
      for (const falla of resumen.fallaron) console.error(`    not ok ${falla.numero} - ${falla.descripcion}`)
      for (const diagnostico of resumen.diagnosticos) console.error(`    ${diagnostico}`)
    }
  } catch (error) {
    archivosConFallas++
    console.error(`✗ ${archivo}: ${error instanceof Error ? error.message : String(error)}`)
    await cliente.query('rollback').catch(() => {})
  } finally {
    await cliente.end()
  }
}

console.log(`\n${totalPasaron} tests en verde, ${archivosConFallas} archivo(s) con fallas.`)
process.exit(archivosConFallas === 0 ? 0 : 1)
