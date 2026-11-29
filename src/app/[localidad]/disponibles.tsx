import { DisponiblesAhora } from '@/componentes/disponibles-ahora'
import { listarConductores } from '@/lib/datos/conductores'
import { listarDisponibilidades } from '@/lib/datos/disponibilidades'
import { resumirConductor } from '@/lib/datos/mapeos'
import type { Localidad } from '@/lib/datos/tipos'

export async function Disponibles({ localidad }: { localidad: Localidad }) {
  const [conductores, disponibilidades] = await Promise.all([
    listarConductores(localidad.id),
    listarDisponibilidades(localidad.id),
  ])
  return (
    <DisponiblesAhora
      localidadId={localidad.id}
      localidadSlug={localidad.slug}
      zonaHoraria={localidad.config.zonaHoraria}
      conductores={conductores.map(resumirConductor)}
      iniciales={disponibilidades}
    />
  )
}
