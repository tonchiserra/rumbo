'use client'

import { startTransition, useActionState, type FormEvent } from 'react'
import type { ActionResult } from '@/lib/actions/result'

type FormAction<T> = (previous: ActionResult<T> | null, form: FormData) => Promise<ActionResult<T>>
type State<T> = { result: ActionResult<T> | null; version: number }

/**
 * useActionState for long forms. React resets a `<form action>` after every submission, even when the
 * action returns a validation error, and the driver would lose what they typed. Here the form submits
 * from onSubmit (no automatic reset) and `version` grows only on success: use it as the form `key`
 * to start over with the fresh server values.
 */
export function useFormAction<T>(action: FormAction<T>) {
  const [state, dispatch, pending] = useActionState(
    async (previous: State<T>, form: FormData): Promise<State<T>> => {
      const result = await action(previous.result, form)
      return { result, version: result.ok ? previous.version + 1 : previous.version }
    },
    { result: null, version: 0 },
  )

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const form = new FormData(event.currentTarget, submitter)
    startTransition(() => dispatch(form))
  }

  return { result: state.result, version: state.version, onSubmit, pending }
}
