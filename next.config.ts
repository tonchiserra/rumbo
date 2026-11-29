import type { NextConfig } from 'next'
import { DEFAULT_TOWN } from './src/lib/config/app'
import { securityHeaders } from './src/lib/config/security'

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
    // Temporary (307): once there are more towns, `/` becomes a town picker.
    return [{ source: '/', destination: `/${DEFAULT_TOWN}`, permanent: false }]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321',
          development: process.env.NODE_ENV !== 'production',
        }),
      },
    ]
  },
}

export default nextConfig
