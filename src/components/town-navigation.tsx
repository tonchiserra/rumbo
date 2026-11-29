'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { rutaSeccion, SECCIONES, seccionActiva } from '@/lib/dominio/navegacion'

/** Navegación inferior, al alcance del pulgar (mobile first). */
export function NavegacionLocalidad({ localidad }: { localidad: string }) {
  const activa = seccionActiva(usePathname(), localidad)
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-black/10 bg-fondo pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {SECCIONES.map(({ segmento, etiqueta }) => (
          <li key={segmento || 'inicio'}>
            <Link
              href={rutaSeccion(localidad, segmento)}
              aria-current={activa === segmento ? 'page' : undefined}
              className="flex h-16 items-center justify-center text-sm aria-[current=page]:font-semibold aria-[current=page]:text-acento"
            >
              {etiqueta}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
