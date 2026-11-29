import Image from 'next/image'
import { ViewTransition } from 'react'
import { urlPublicaFoto } from '@/lib/datos/fotos'
import { iniciales } from '@/lib/dominio/formato'
import { envPublico } from '@/lib/env'

const TAMANOS = {
  chico: { px: 48, clase: 'size-12 text-base' },
  grande: { px: 96, clase: 'size-24 text-2xl' },
} as const

/**
 * Foto del conductor o sus iniciales.
 * `idTransicion` la convierte en elemento compartido entre la tarjeta del directorio y el perfil (spec 10.2).
 * Pasarlo SOLO ahí: dos elementos con el mismo nombre en la misma página rompen la transición.
 * `unoptimized`: las fotos ya se suben reducidas a ~512 px en WebP (spec, sección 12).
 */
export function AvatarConductor({
  nombre,
  fotoPath,
  tamano = 'chico',
  idTransicion,
}: {
  nombre: string
  fotoPath: string | null
  tamano?: keyof typeof TAMANOS
  idTransicion?: string
}) {
  const { px, clase } = TAMANOS[tamano]
  const contenido = fotoPath ? (
    <Image
      src={urlPublicaFoto(envPublico().NEXT_PUBLIC_SUPABASE_URL, fotoPath)}
      alt=""
      width={px}
      height={px}
      unoptimized
      className={`${clase} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`${clase} flex shrink-0 items-center justify-center rounded-full bg-acento/10 font-semibold text-texto`}
    >
      {iniciales(nombre)}
    </span>
  )
  if (!idTransicion) return contenido
  return (
    <ViewTransition name={`foto-conductor-${idTransicion}`} share="morph" default="none">
      {contenido}
    </ViewTransition>
  )
}
