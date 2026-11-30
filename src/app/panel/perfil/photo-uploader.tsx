'use client'

import { startTransition, useActionState, useId, type ChangeEvent } from 'react'
import { DriverAvatar } from '@/components/driver-avatar'
import { ResultNotice } from '@/components/forms/result-notice'
import { failure, type ActionResult } from '@/lib/actions/result'
import { resizePhoto } from '@/lib/browser/resize-photo'
import { checkOriginalPhoto, ORIGINAL_PHOTO_TYPES } from '@/lib/domain/photo'
import { uploadPhoto } from './actions'

type UploadResult = ActionResult<{ photoPath: string }>

/**
 * Checks the picked photo (type and size), shrinks it to ~512 px WebP in the browser and uploads it
 * through the Server Action (spec 12). The checks and the resize run inside the action state, so
 * "Subiendo la foto…" covers both steps and a rejected file never reaches the server.
 */
async function prepareAndUpload(previous: UploadResult | null, file: File): Promise<UploadResult> {
  const problem = checkOriginalPhoto(file)
  if (problem) return failure('invalid', problem)
  let resized: File
  try {
    resized = await resizePhoto(file)
  } catch {
    return failure('invalid', 'No pudimos leer la foto. Probá con otra.')
  }
  const form = new FormData()
  form.set('photo', resized)
  return uploadPhoto(previous, form)
}

/** The new photo arrives with the action's re-render (updateTag), as the `photoPath` prop. */
export function PhotoUploader({ name, photoPath, disabled }: { name: string; photoPath: string | null; disabled: boolean }) {
  const id = useId()
  const [result, dispatch, pending] = useActionState(prepareAndUpload, null)

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    // Lets the driver pick the same file again after an error.
    input.value = ''
    if (file) startTransition(() => dispatch(file))
  }

  return (
    <section aria-labelledby="photo-title" className="flex flex-col gap-3">
      <h2 id="photo-title" className="text-xl font-semibold">
        Foto
      </h2>
      <div className="flex items-center gap-4">
        <DriverAvatar name={name} photoPath={photoPath} size="large" />
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor={id} className="text-sm font-medium">
            {photoPath ? 'Cambiar la foto' : 'Subir una foto'}
          </label>
          <input
            id={id}
            type="file"
            accept={ORIGINAL_PHOTO_TYPES.join(',')}
            onChange={choose}
            disabled={disabled || pending}
            aria-describedby={`${id}-hint`}
            className="w-full text-sm file:mr-3 file:h-11 file:rounded-full file:border-0 file:bg-accent file:px-5 file:font-semibold file:text-white disabled:opacity-60"
          />
          <p id={`${id}-hint`} className="text-sm text-muted">
            JPG, PNG o WebP, hasta 20 MB. La achicamos antes de subirla.
          </p>
        </div>
      </div>
      {pending ? <p role="status">Subiendo la foto…</p> : <ResultNotice result={result} success="Listo, actualizamos tu foto." />}
    </section>
  )
}
