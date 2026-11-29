import type { ActionResult } from '@/lib/actions/result'

/** What was submitted, by field. Files are left out. */
export type FormValues = Readonly<Record<string, readonly string[]>>

export function readFormValues(form: FormData): FormValues {
  const values: Record<string, string[]> = {}
  for (const [name, value] of form.entries()) {
    if (typeof value === 'string') (values[name] ??= []).push(value)
  }
  return values
}

/** True before the first submission and after a successful one (useFormAction clears the values). */
export function isPristine(values: FormValues): boolean {
  return Object.keys(values).length === 0
}

export function firstValue(values: FormValues, name: string): string | undefined {
  return values[name]?.[0]
}

export function hasValue(values: FormValues, name: string, value: string): boolean {
  return values[name]?.includes(value) ?? false
}

/** Message of a field after a failed Server Action (`fields` comes from failureFromZod). */
export function fieldError(result: ActionResult<unknown> | null, name: string): string | undefined {
  return result && !result.ok ? result.error.fields?.[name] : undefined
}
