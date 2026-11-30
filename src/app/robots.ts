import type { MetadataRoute } from 'next'

/**
 * The public pages are indexable. Sign-in, the dashboards and the internal routes are not
 * (they are protected anyway), nor the internal UI kit page. Vercel previews already send X-Robots-Tag: noindex.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/panel', '/admin', '/ingresar', '/registro', '/reclamar', '/auth', '/api', '/ui-kit'],
    },
  }
}
