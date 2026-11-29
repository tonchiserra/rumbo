import type { NextConfig } from 'next'
import { LOCALIDAD_POR_DEFECTO } from './src/lib/config/app'
import { cabecerasSeguridad } from './src/lib/config/seguridad'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
  poweredByHeader: false,
  async redirects() {
    // Temporal (307): cuando haya más localidades, `/` va a ser un selector.
    return [{ source: '/', destination: `/${LOCALIDAD_POR_DEFECTO}`, permanent: false }]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: cabecerasSeguridad({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321',
          desarrollo: process.env.NODE_ENV !== 'production',
        }),
      },
    ]
  },
}

export default nextConfig
