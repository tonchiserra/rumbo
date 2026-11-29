// SOLO para los E2E: prende o apaga la disponibilidad de un conductor ficticio en la base de DESARROLLO.
// Uso: node --env-file-if-exists=.env.db scripts/e2e-disponibilidad.mjs <prender|apagar> <slug>
import { conectarDesarrollo } from './lib/conexion.mjs'

const [accion, slug] = process.argv.slice(2)
if (!['prender', 'apagar'].includes(accion) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) {
  console.error('Uso: e2e-disponibilidad.mjs <prender|apagar> <slug>')
  process.exit(1)
}

const cliente = await conectarDesarrollo()
try {
  if (accion === 'prender') {
    const { rowCount } = await cliente.query(
      `insert into public.disponibilidades (conductor_id, localidad_id, hasta)
       select id, localidad_id, now() + interval '1 hour' from public.conductores where slug = $1
       on conflict (conductor_id) do update set hasta = excluded.hasta`,
      [slug],
    )
    if (rowCount === 0) throw new Error(`No existe el conductor ${slug}`)
  } else {
    await cliente.query(
      'delete from public.disponibilidades where conductor_id in (select id from public.conductores where slug = $1)',
      [slug],
    )
  }
} finally {
  await cliente.end()
}
