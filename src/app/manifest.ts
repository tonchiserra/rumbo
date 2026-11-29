import type { MetadataRoute } from 'next'
import { COLOR_FONDO, COLOR_TEMA, LOCALIDAD_POR_DEFECTO, NOMBRE_APP } from '@/lib/config/app'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: NOMBRE_APP,
    short_name: NOMBRE_APP,
    description: 'Remises, guardias y viajes compartidos de tu pueblo.',
    lang: 'es-AR',
    start_url: `/${LOCALIDAD_POR_DEFECTO}`,
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: COLOR_FONDO,
    theme_color: COLOR_TEMA,
    icons: [
      { src: '/icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
