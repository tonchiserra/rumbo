import Link from 'next/link'
import { AvatarConductor } from '@/componentes/avatar-conductor'
import { HACIA_ADELANTE } from '@/componentes/transicion-pagina'
import type { ConductorPublico } from '@/lib/datos/tipos'
import { textoVehiculo } from '@/lib/dominio/formato'

/** Tarjeta del directorio. La foto es elemento compartido con el perfil (idTransicion). */
export function TarjetaConductor({ localidad, conductor }: { localidad: string; conductor: ConductorPublico }) {
  const vehiculo = textoVehiculo(conductor.vehiculo)
  return (
    <Link
      href={`/${localidad}/conductores/${conductor.slug}`}
      prefetch={true}
      transitionTypes={HACIA_ADELANTE}
      className="flex items-center gap-3 rounded-2xl border border-black/10 p-4"
    >
      <AvatarConductor nombre={conductor.nombre} fotoPath={conductor.fotoPath} idTransicion={conductor.id} />
      <div className="min-w-0">
        <p className="font-semibold">{conductor.nombre}</p>
        {vehiculo ? <p className="text-sm opacity-80">{vehiculo}</p> : null}
        {conductor.servicios.length > 0 ? (
          <p className="mt-1 text-sm opacity-80">{conductor.servicios.map((s) => s.nombre).join(' · ')}</p>
        ) : null}
      </div>
    </Link>
  )
}
