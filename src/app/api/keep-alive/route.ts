import { handleSchedule } from '@vercel/schedules'
import { keepAlive, keepAliveTargets } from '@/lib/keep-alive'

/**
 * Target of the daily Vercel Schedule "supabase-keep-alive" (vercel.ts). The schedule/v1beta trigger
 * makes this function private: only Vercel's scheduler can invoke it. handleSchedule answers 400 to
 * anything that is not a schedule run. A thrown error becomes a 500 in the schedule's history (no retry).
 */
export const POST = handleSchedule(async (metadata) => {
  const results = await keepAlive(keepAliveTargets(process.env))
  console.log(JSON.stringify({ schedule: metadata.name, executionId: metadata.executionId, results }))

  const failed = results.filter((result) => !result.ok)
  if (failed.length > 0) {
    throw new Error(
      `Keep-alive failed for: ${failed.map((result) => `${result.name} (${result.status ?? 'network error'})`).join(', ')}`,
    )
  }
})
