import { describe, expect, it, vi } from 'vitest'
import { keepAlive, keepAliveTargets, pingTarget, type KeepAliveTarget } from './keep-alive'

const DEPLOYMENT = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://prodprodprodprodprod.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_PRODPRODPRODPRODPROD',
}
const DEVELOPMENT = {
  KEEP_ALIVE_DEV_SUPABASE_URL: 'https://devdevdevdevdevdevdevd.supabase.co',
  KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_DEVDEVDEVDEVDEVDEVDEV',
}
const TARGET: KeepAliveTarget = {
  name: 'deployment',
  url: DEPLOYMENT.NEXT_PUBLIC_SUPABASE_URL,
  publishableKey: DEPLOYMENT.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
}

describe('keepAliveTargets', () => {
  it('pings only the deployment project when no development project is configured', () => {
    expect(keepAliveTargets(DEPLOYMENT)).toEqual([TARGET])
  })

  it('adds the development project when both of its variables are set', () => {
    expect(keepAliveTargets({ ...DEPLOYMENT, ...DEVELOPMENT })).toEqual([
      TARGET,
      {
        name: 'development',
        url: DEVELOPMENT.KEEP_ALIVE_DEV_SUPABASE_URL,
        publishableKey: DEVELOPMENT.KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY,
      },
    ])
  })

  it('fails if only one development variable is set', () => {
    expect(() =>
      keepAliveTargets({ ...DEPLOYMENT, KEEP_ALIVE_DEV_SUPABASE_URL: DEVELOPMENT.KEEP_ALIVE_DEV_SUPABASE_URL }),
    ).toThrow(/KEEP_ALIVE_DEV_SUPABASE_URL/)
  })

  it('fails if the deployment variables are missing', () => {
    expect(() => keepAliveTargets({})).toThrow(/NEXT_PUBLIC_SUPABASE_URL/)
  })

  it('fails if the development project is the deployment project', () => {
    expect(() =>
      keepAliveTargets({
        ...DEPLOYMENT,
        KEEP_ALIVE_DEV_SUPABASE_URL: DEPLOYMENT.NEXT_PUBLIC_SUPABASE_URL,
        KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY: DEVELOPMENT.KEEP_ALIVE_DEV_SUPABASE_PUBLISHABLE_KEY,
      }),
    ).toThrow(/same/)
  })
})

describe('pingTarget', () => {
  it('reads one town id with the publishable key', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('[]', { status: 200 }))
    await expect(pingTarget(TARGET, fetchImpl)).resolves.toEqual({ name: 'deployment', ok: true, status: 200 })

    const call = fetchImpl.mock.calls[0]
    expect(call).toBeDefined()
    const [url, init] = call as Parameters<typeof fetch>
    expect(String(url)).toBe('https://prodprodprodprodprod.supabase.co/rest/v1/towns?select=id&limit=1')
    expect(new Headers(init?.headers).get('apikey')).toBe(TARGET.publishableKey)
    expect(new Headers(init?.headers).has('authorization')).toBe(false)
  })

  it('reports an HTTP error', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('paused', { status: 503 }))
    await expect(pingTarget(TARGET, fetchImpl)).resolves.toEqual({ name: 'deployment', ok: false, status: 503 })
  })

  it('reports a network error without throwing', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(pingTarget(TARGET, fetchImpl)).resolves.toEqual({ name: 'deployment', ok: false, status: null })
  })
})

describe('keepAlive', () => {
  it('pings every target', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('[]', { status: 200 }))
    const targets = keepAliveTargets({ ...DEPLOYMENT, ...DEVELOPMENT })
    const results = await keepAlive(targets, fetchImpl)
    expect(results.map((result) => [result.name, result.ok])).toEqual([
      ['deployment', true],
      ['development', true],
    ])
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})
