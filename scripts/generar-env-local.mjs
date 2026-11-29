// Genera .env.local con la URL y la clave PUBLICABLE del proyecto de desarrollo en la nube.
// Nunca escribe la clave secreta ni la contraseña de la base: la app no las usa.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { elegirClavePublicable } from './lib/claves.mjs'
import { leerDestinoDesarrollo } from './lib/destino-desarrollo.mjs'

const { ref } = leerDestinoDesarrollo(process.env)
const salida = execFileSync('pnpm', ['exec', 'supabase', 'projects', 'api-keys', `--remote=${ref}`, '-o', 'json'], {
  encoding: 'utf8',
})
const clave = elegirClavePublicable(JSON.parse(salida))

writeFileSync(
  '.env.local',
  [
    '# Generado por scripts/generar-env-local.mjs (proyecto de desarrollo). No commitear.',
    `NEXT_PUBLIC_SUPABASE_URL=https://${ref}.supabase.co`,
    `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${clave}`,
    '',
  ].join('\n'),
)
console.log('.env.local actualizado (proyecto de desarrollo)')
