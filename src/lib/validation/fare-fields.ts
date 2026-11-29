// Field names of the fares form. No Zod here: the form (a Client Component) imports them too.
export const priceFieldName = (destinationId: string) => `price:${destinationId}`
export const noteFieldName = (destinationId: string) => `note:${destinationId}`

/** Same limit as the fares_note_length CHECK. */
export const FARE_NOTE_MAX_LENGTH = 140
