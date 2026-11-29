import Link from 'next/link'
import type { Servicio } from '@/lib/datos/tipos'

const CLASE_OPCION =
  'inline-flex h-9 items-center rounded-full border border-black/15 px-3 text-sm aria-[current=page]:border-acento aria-[current=page]:bg-acento aria-[current=page]:text-white'

export function FiltroServicios({
  localidad,
  servicios,
  activo,
}: {
  localidad: string
  servicios: Servicio[]
  activo: string | null
}) {
  const base = `/${localidad}/conductores`
  return (
    <nav aria-label="Filtrar por servicio">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href={base} scroll={false} aria-current={activo === null ? 'page' : undefined} className={CLASE_OPCION}>
            Todos
          </Link>
        </li>
        {servicios.map((servicio) => (
          <li key={servicio.slug}>
            <Link
              href={`${base}?servicio=${servicio.slug}`}
              scroll={false}
              aria-current={activo === servicio.slug ? 'page' : undefined}
              className={CLASE_OPCION}
            >
              {servicio.nombre}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
