import type { MetadataRoute } from 'next'
import { APP_NAME, BACKGROUND_COLOR, DEFAULT_TOWN, THEME_COLOR } from '@/lib/config/app'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: APP_NAME,
    short_name: APP_NAME,
    description: 'Remises, guardias y viajes compartidos de tu pueblo.',
    lang: 'es-AR',
    start_url: `/${DEFAULT_TOWN}`,
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: BACKGROUND_COLOR,
    theme_color: THEME_COLOR,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
