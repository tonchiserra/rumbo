import { z } from 'zod'
import { FARE_NOTE_MAX_LENGTH, noteFieldName, priceFieldName } from './fare-fields'
import { formText } from './form-data'
import { optionalPriceField, optionalText } from './price'

/** A driver's own fare as the form edits it. */
export type OwnFare = { destinationId: string; price: number; note: string | null }

/** What the form sent for one destination: price null means "no own fare" (the base fare is shown). */
export type SubmittedFare = { destinationId: string; price: number | null; note: string | null }

const noteField = optionalText(FARE_NOTE_MAX_LENGTH, `La nota puede tener hasta ${FARE_NOTE_MAX_LENGTH} caracteres.`)

/**
 * One price and one note field per destination of the town. Fields of other destinations are ignored,
 * and so is a destination the form did not send at all: a form opened before the admin added or
 * replaced a destination must not delete an own fare it never showed. An empty price does delete it.
 * Field errors are keyed by field name, so the form shows each one next to its input.
 */
export function readFaresForm(form: FormData, destinationIds: readonly string[]) {
  const sent = destinationIds.filter((id) => form.has(priceFieldName(id)) || form.has(noteFieldName(id)))
  const shape: Record<string, typeof optionalPriceField | typeof noteField> = Object.fromEntries(
    sent.flatMap((id) => [
      [priceFieldName(id), optionalPriceField],
      [noteFieldName(id), noteField],
    ]),
  )
  const raw = Object.fromEntries(Object.keys(shape).map((name) => [name, formText(form, name)]))
  return z
    .object(shape)
    .transform((values, ctx) => {
      const fares: SubmittedFare[] = sent.map((destinationId) => ({
        destinationId,
        price: values[priceFieldName(destinationId)] as number | null,
        note: values[noteFieldName(destinationId)] as string | null,
      }))
      for (const fare of fares) {
        if (fare.price === null && fare.note !== null) {
          ctx.addIssue({ code: 'custom', path: [priceFieldName(fare.destinationId)], message: 'Escribí el precio o borrá la nota.' })
        }
      }
      return fares
    })
    .safeParse(raw)
}

/**
 * What to write: only the fares that changed, so "actualizado hace X días" (spec 8.3) keeps its
 * meaning when the driver saves the form after changing a single price.
 */
export function diffFares(current: readonly OwnFare[], submitted: readonly SubmittedFare[]): { upserts: OwnFare[]; deletes: string[] } {
  const byDestination = new Map(current.map((fare) => [fare.destinationId, fare]))
  const upserts: OwnFare[] = []
  const deletes: string[] = []
  for (const fare of submitted) {
    const existing = byDestination.get(fare.destinationId)
    if (fare.price === null) {
      if (existing) deletes.push(fare.destinationId)
    } else if (!existing || existing.price !== fare.price || existing.note !== fare.note) {
      upserts.push({ destinationId: fare.destinationId, price: fare.price, note: fare.note })
    }
  }
  return { upserts, deletes }
}
