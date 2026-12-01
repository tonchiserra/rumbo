import { z } from 'zod'

/**
 * Daily keep-alive (spec 14): free Supabase projects pause after 7 days without activity.
 * Each ping is an anonymous read with the publishable key, subject to RLS. Never the secret key.
 */
export type KeepAliveTarget = { name: 'deployment' | 'development'; url: string; publishableKey: string }
export type PingResult = { name: KeepAliveTarget['name']; ok: boolean; status: number | null }

const targetSchema = z.object({ url: z.url(), publishableKey: z.string().min(20) })
const TIMEOUT_MS = 10_000

function parseTarget(
  name: KeepAliveTarget['name'],
  values: { url: string | undefined; publishableKey: string | undefined },
  variables: string,
): KeepAliveTarget {
  const result = targetSchema.safeParse(values)
  if (!result.success) throw new Error(`Keep-alive: invalid or missing ${variables}`)
  return { name, ...result.data }
}

/** The deployment's own project and, when both variables are set, the development project. */
export function keepAliveTargets(env: Record<string, string | undefined>): KeepAliveTarget[] {
  const deployment = parseTarget(
    'deployment',
    { url: env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
    'NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  )
  if (!env.KEEP_ALIVE_DEV_SUPABASE_URL && !env.KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY) return [deployment]

  const development = parseTarget(
    'development',
    { url: env.KEEP_ALIVE_DEV_SUPABASE_URL, publishableKey: env.KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY },
    'KEEP_ALIVE_DEV_SUPABASE_URL / KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY',
  )
  if (new URL(development.url).origin === new URL(deployment.url).origin) {
    throw new Error('Keep-alive: the development project is the same as the deployment project')
  }
  return [deployment, development]
}

/** Minimal anonymous read: the id of one town (towns are public). */
export async function pingTarget(target: KeepAliveTarget, fetchImpl: typeof fetch = fetch): Promise<PingResult> {
  const url = new URL('/rest/v1/towns?select=id&limit=1', target.url)
  try {
    const response = await fetchImpl(url, {
      headers: { apikey: target.publishableKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    await response.body?.cancel()
    return { name: target.name, ok: response.ok, status: response.status }
  } catch {
    return { name: target.name, ok: false, status: null }
  }
}

export function keepAlive(targets: KeepAliveTarget[], fetchImpl: typeof fetch = fetch): Promise<PingResult[]> {
  return Promise.all(targets.map((target) => pingTarget(target, fetchImpl)))
}
