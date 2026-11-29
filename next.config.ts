import type { NextConfig } from 'next'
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
