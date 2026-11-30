import { Notice } from '@/components/ui/notice'
import type { ActionResult } from '@/lib/actions/result'

/** Result of the last submission: success in a polite status, errors in an alert (spec 11). */
export function ResultNotice({ result, success }: { result: ActionResult<unknown> | null; success?: string }) {
  if (!result) return null
  if (result.ok) return success ? <Notice tone="success">{success}</Notice> : null
  return <Notice tone="error">{result.error.message}</Notice>
}
