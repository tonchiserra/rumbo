import type { NextConfig } from 'next'
import { DEFAULT_TOWN } from './src/lib/config/app'
import { securityHeaders } from './src/lib/config/security'
import { parsePublicEnv } from './src/lib/env'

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
    return [
      { source: '/', destination: `/${DEFAULT_TOWN}`, permanent: false },
      // The admin has no home of its own: it opens on drivers, as the post-sign-in redirect does (spec 6).
      { source: '/admin', destination: '/admin/conductores', permanent: false },
    ]
  },
  async headers() {
    // Fails `next build` and `next dev` when the Supabase variables are missing or invalid: a CSP
    // built without them would block Supabase in the browser. `next typegen` never calls headers().
    const { NEXT_PUBLIC_SUPABASE_URL } = parsePublicEnv(process.env)
    return [
      {
        source: '/:path*',
        headers: securityHeaders({
          supabaseUrl: NEXT_PUBLIC_SUPABASE_URL,
          development: process.env.NODE_ENV !== 'production',
        }),
      },
    ]
  },
}

export default nextConfig
