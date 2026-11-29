import type { ActionResult } from '@/lib/actions/result'

/** Result of the last submission: success in a polite status, errors in an alert (spec 11). */
export function ResultNotice({ result, success }: { result: ActionResult<unknown> | null; success?: string }) {
  if (!result) return null
  if (result.ok) {
    return success ? (
      <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-900">
        {success}
      </p>
    ) : null
  }
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-900">
      {result.error.message}
    </p>
  )
}
