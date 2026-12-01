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
  // Development only: lets a phone on the same network open the dev server by the Mac's IP
  // (http://192.168.x.x:3000) or its .local name. Without it Next rejects the dev websocket from
  // those origins and the page never hydrates (no button with a handler works).
  allowedDevOrigins: ['192.168.*.*', '*.local'],
  experimental: {
    // Profile photos are uploaded by a Server Action (httpOnly session, plan 3 decision 1). The
    // resized photo weighs 50–150 KB; the limit is the bucket's 2 MB plus the multipart overhead.
    serverActions: { bodySizeLimit: '2.1mb' },
  },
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
      // The notification-only service worker (ride requests): browsers must always get its latest version.
      {
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
        ],
      },
    ]
  },
}

export default nextConfig
