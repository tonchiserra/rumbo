import type { VercelConfig } from '@vercel/config/v1'

export const config: VercelConfig = {
  framework: 'nextjs',
  // Next to both Supabase projects (sa-east-1, São Paulo). Hobby allows any single region.
  regions: ['gru1'],
  functions: {
    // Private: the schedule trigger leaves this function without a public URL (@vercel/schedules README).
    'src/app/api/keep-alive/route.ts': {
      experimentalTriggers: [{ type: 'schedule/v1beta' }],
    },
  },
  schedules: {
    // Keep the name stable: renaming deletes the schedule and its history. Hobby jitter is always 15 min.
    'supabase-keep-alive': {
      schedule: '0 9 * * *',
      timezone: 'America/Argentina/Buenos_Aires',
      // Build output path of the route (.vercel/output/functions/api/keep-alive.func), not the source file.
      function: 'api/keep-alive',
    },
  },
}
