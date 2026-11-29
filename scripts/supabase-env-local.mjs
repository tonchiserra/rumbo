// Genera .env.local con la URL y la clave publicable de Supabase local.
// Nunca escribe la clave secreta: la app no la usa.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const salida = execFileSync('pnpm', ['exec', 'supabase', 'status', '-o', 'env'], { encoding: 'utf8' })

const valores = Object.fromEntries(
  salida
    .split('\n')
    .map((linea) => /^([A-Z0-9_]+)="?(.*?)"?$/.exec(linea.trim()))
    .filter((coincidencia) => coincidencia !== null)
    .map((coincidencia) => [coincidencia[1], coincidencia[2]]),
)

for (const clave of ['API_URL', 'PUBLISHABLE_KEY']) {
  if (!valores[clave]) {
    console.error(`Falta ${clave} en la salida de "supabase status". ¿Está corriendo "pnpm db:start"?`)
    process.exit(1)
  }
}

writeFileSync(
  '.env.local',
  [
    '# Generado por scripts/supabase-env-local.mjs. No commitear.',
    `NEXT_PUBLIC_SUPABASE_URL=${valores.API_URL}`,
    `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${valores.PUBLISHABLE_KEY}`,
    '',
  ].join('\n'),
)
console.log('.env.local actualizado')
