// Corre la CLI de Supabase SIEMPRE contra el proyecto de DESARROLLO en la nube.
// Uso: node scripts/supabase-desarrollo.mjs <comando...> [--guardar-en <archivo>]
// --guardar-en escribe la salida estándar en el archivo solo si el comando termina bien.
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { leerDestinoDesarrollo } from './lib/destino-desarrollo.mjs'

const { ref, password } = leerDestinoDesarrollo(process.env)
const argumentos = process.argv.slice(2)

let archivoSalida = null
const indice = argumentos.indexOf('--guardar-en')
if (indice !== -1) {
  archivoSalida = argumentos[indice + 1]
  if (!archivoSalida) {
    console.error('Falta el archivo después de --guardar-en')
    process.exit(1)
  }
  argumentos.splice(indice, 2)
}

const resultado = spawnSync('pnpm', ['exec', 'supabase', ...argumentos, `--remote=${ref}`], {
  env: { ...process.env, SUPABASE_DB_PASSWORD: password },
  stdio: archivoSalida ? ['inherit', 'pipe', 'inherit'] : 'inherit',
  encoding: 'utf8',
  maxBuffer: 20 * 1024 * 1024,
})

if (resultado.status !== 0) process.exit(resultado.status ?? 1)
if (archivoSalida) {
  writeFileSync(archivoSalida, resultado.stdout)
  console.log(`Guardado en ${archivoSalida}`)
}
